import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const html=readFileSync(new URL('./public/table.html',import.meta.url),'utf8')
const source=readFileSync(new URL('./public/play.mjs',import.meta.url),'utf8').replace(/^import .*\n/,'')
const selectors={}
for(const id of ['music','sound','lang']){
 const tag=html.match(new RegExp('<button id='+id+'[^>]*>'))?.[0]
 assert.ok(tag,'Missing '+id)
 const action=tag.match(/data-do=([^ >]+)/)?.[1]
 assert.equal(action,id,'Button action must match control')
 selectors['#'+id]={dataset:{do:action},attributes:{},setAttribute(k,v){this.attributes[k]=v},matches:()=>false,closest(){return this}}
}
for(const s of ['#main','#hero','.tag','#nick','#code'])selectors[s]={innerHTML:'',value:'',textContent:''}
let playing=false,beeps=0,cancelled=0
const audioParam=()=>({value:0,exponentialRampToValueAtTime(){}})
class Audio{play(){playing=true;return Promise.resolve()}pause(){playing=false}}
class AudioContext{createOscillator(){return {frequency:audioParam(),connect(g){return g},start(){beeps++},stop(){}}}createGain(){return {gain:audioParam(),connect(){}}}}
const context={document:{querySelector:s=>selectors[s]??null,referrer:''},localStorage:{},sessionStorage:{},crypto,location:{search:''},URLSearchParams,Audio,AudioContext,window:{speechSynthesis:{cancel(){cancelled++}}},setInterval(){},setTimeout(){},clearTimeout(){},console}
vm.runInNewContext(source,context)
const click=id=>context.document.onclick({target:selectors['#'+id]})
const storage=context.localStorage
click('music')
assert.equal(storage.quiet,'1');assert.equal(playing,false)
assert.equal(selectors['#music'].attributes['aria-pressed'],'false')
click('sound');assert.equal(storage.mute,'1');assert.equal(cancelled,1);assert.equal(playing,false)
const quietBeeps=beeps;click('music');assert.equal(storage.quiet,'0');assert.equal(playing,true);assert.equal(beeps,quietBeeps)
click('sound');assert.equal(storage.mute,'0');assert.ok(beeps>quietBeeps)
selectors['#nick'].value='Tester';selectors['#code'].value='123456'
click('lang');assert.equal(storage.lang,'en');assert.match(selectors['#main'].innerHTML,/Race to 67/);assert.equal(selectors['#nick'].value,'Tester');assert.equal(selectors['#code'].value,'123456')
click('lang');assert.equal(storage.lang,'zh');assert.match(selectors['#main'].innerHTML,/开一桌/)
console.log('PASS: music, sound, language, and preserved form fields')
