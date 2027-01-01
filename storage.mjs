import {randomUUID} from 'node:crypto'
export const schema=`
CREATE TABLE IF NOT EXISTS game_rooms (
 code text primary key, v text not null, data text not null, touched bigint not null, active boolean not null);
CREATE TABLE IF NOT EXISTS game_gate (id int primary key, until_at timestamptz NOT NULL);
INSERT INTO game_gate VALUES(1,'epoch') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS game_reports(
 id bigint generated always as identity primary key, created timestamptz default now(),
 category text not null, detail text, context jsonb, status text default 'pending'
 check(status in ('pending','reviewed','working','testing','fixed','decision','closed')),
 public_summary varchar(220), reviewed_at timestamptz);
CREATE OR REPLACE VIEW game_public_reports AS
 SELECT id,category,status,public_summary FROM game_reports
 WHERE reviewed_at IS NOT NULL AND status <> 'pending' AND length(trim(public_summary))>0;
CREATE OR REPLACE FUNCTION reserve_idle_release() RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN
 PERFORM 1 FROM game_gate WHERE id=1 FOR UPDATE;
 IF EXISTS (SELECT 1 FROM game_rooms WHERE active AND touched>extract(epoch from clock_timestamp())*1000-120000)
 OR EXISTS (SELECT 1 FROM game_gate WHERE until_at>now()) THEN RETURN false; END IF;
 UPDATE game_gate SET until_at=now()+interval '5 minutes' WHERE id=1;
 RETURN true;
END $$;`
export function storage(pool){
 const query=(s,p)=>pool.query(s,p)
 return {
 async get(code){
  const row=(await query('SELECT data,v,touched FROM game_rooms WHERE code=$1',[code])).rows[0]
  if(row)return {...row,at:Number(row.touched)}
 },
 async put(code,v,data,at,del){
  if(del)return (await query('DELETE FROM game_rooms WHERE code=$1 AND v=$2',[code,v])).rowCount
  let active=!['end','lobby'].includes(JSON.parse(data).phase)
  const params=[code,randomUUID(),data,at,active]
  if(!v)return (await query('INSERT INTO game_rooms VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',params)).rowCount
  // Lock the gate only for the transition into a match. Never interrupt an existing match.
  let result=await query(`WITH gate AS (SELECT until_at FROM game_gate WHERE id=1 FOR SHARE),
  changed AS (UPDATE game_rooms SET v=$2,data=$3,touched=$4,active=$5
   WHERE code=$1 AND v=$6 AND (active OR NOT $5 OR (SELECT until_at<=now() FROM gate)) RETURNING code)
  SELECT EXISTS(SELECT FROM changed) AS saved, (SELECT until_at>now() FROM gate) AS paused`,[...params,v])
  if(!result.rows[0].saved&&result.rows[0].paused&&active)throw 'updating'
  return result.rows[0].saved
 },
 async report({category,detail,context}){
  const x=await query(`INSERT INTO game_reports(category,detail,context)
   SELECT $1,$2,$3 WHERE (SELECT count(*) FROM game_reports WHERE created>now()-interval '1 day')<300 RETURNING id`,[category,detail,JSON.stringify(context)])
  return x.rows[0]?.id
 },
 async board(){return (await query('SELECT * FROM game_public_reports ORDER BY id DESC LIMIT 100')).rows},
 async cleanup(){
  await query('DELETE FROM game_rooms WHERE touched<$1',[Date.now()-120000])
  await query("UPDATE game_reports SET detail=NULL,context=NULL WHERE detail IS NOT NULL AND created<now()-interval '30 days'")
 }
 }
}
export async function connect(url){
 const {Pool}=await import('pg')
 const u=new URL(url)
 u.searchParams.delete('sslmode')
 const pool=new Pool({connectionString:u.href,ssl:{rejectUnauthorized:true},max:5,connectionTimeoutMillis:10000,idleTimeoutMillis:10000})
 pool.on('error',()=>console.warn('Database disconnected'))
 await pool.query(schema)
 return storage(pool)
}
