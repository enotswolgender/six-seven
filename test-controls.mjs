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

// The same click handler receives mouse clicks and taps. Exercise it with
// physical cards, computed tiles, repeated values and operators.
Object.assign(context,await import('./public/math.mjs'))
for(const key of ['.expr','.play-pool',...['answer','undo','redo','clear','left','right'].map(f=>'[data-do="'+f+'"]')])selectors[key]={}
const plus={textContent:'+',classList:{toggle(k,on){plus.active=on}},setAttribute(k,v){this[k]=v}}
context.document.querySelectorAll=()=>[plus]
vm.runInContext('r={cards:[13,5,3,1,14],show:true};draw()',context)
const tap=dataset=>context.document.onclick({target:{dataset,textContent:'+',closest(){return this}}})
const tile=i=>tap({tile:String(i)})
const pool=()=>selectors['.play-pool'].innerHTML
for(const id of [0,3]){
 tile(id);assert.match(pool(),new RegExp('chosen" data-tile="'+id+'"'))
 tile(id);assert.doesNotMatch(pool(),/chosen|pick-order|aria-pressed="true"/)
}
tile(3);tile(4);tile(3)
assert.match(pool(),/chosen" data-tile="4"/);assert.doesNotMatch(pool(),/chosen" data-tile="3"/)
tap({do:'op'});assert.equal(plus.active,true);assert.match(pool(),/preview-badge/)
tap({do:'op'});assert.equal(plus.active,false);assert.equal(plus['aria-pressed'],'false');assert.doesNotMatch(pool(),/preview-badge/)
tap({do:'op'});tile(3);tile(5);tile(5)
assert.match(pool(),/result-card/);assert.doesNotMatch(pool(),/chosen|pick-order/)
assert.doesNotMatch(html,/button:hover:enabled\{[^}]*background:var\(--lime\)/)
console.log('PASS: deselection of cards, results and operators')
