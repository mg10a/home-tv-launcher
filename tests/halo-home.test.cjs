const test=require('node:test');
const assert=require('node:assert/strict');
const {choose,list,themes}=require('../halo-home.js');
test('Highlight budget, pin order, missing and duplicate keys',()=>{
 const cards={alert:{},tasks:{},event:{},room:{optional:true},shopping:{}};
 assert.deepEqual(choose(cards,[]),['alert','event','tasks']);
 assert.deepEqual(choose(cards,['room','shopping']),['alert','room','shopping']);
 assert.deepEqual(choose(cards,['room','room']),['alert','room','event']);
 assert.deepEqual(choose({offline:{},room:{}},['room']),['offline','room']);
 assert.deepEqual(choose({quiet:{}},['missing']),['quiet']);
 assert.deepEqual(list(['a','b','a','c','d'],['b','c','d'],2),['b','c']);
});
test('Named colour schemes agree across web and native',()=>{
 const src=require('node:fs').readFileSync('app/src/main/java/uk/homecinema/launcher/TvPage.java','utf8');
 assert.equal(themes.length,6);
 for(const [,base,panel,accent] of themes)assert.ok(src.includes([base,panel,accent].map(c=>c.replace('#','0xff')).join(',')));
});
