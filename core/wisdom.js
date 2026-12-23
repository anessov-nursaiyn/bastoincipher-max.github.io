/* Напоминание дня: карточки «мышление зверя». Порядок = порядок в серии; одна карточка в день, по кругу.
   Карточка вычисляется из локальной даты, поэтому на телефоне и компьютере она одинаковая. */
(function(root){
'use strict';
var CARDS=[
 {id:'lion',t:'Мышление льва',l:['Веди за собой.','Не следуй за толпой.']},
 {id:'eagle',t:'Мышление орла',l:['Лети высоко.','Не трать время на тех, кто мыслит мелко.']},
 {id:'panther',t:'Мышление пантеры',l:['Действуй молча.','Пусть твоё присутствие говорит за тебя.']},
 {id:'fox',t:'Мышление лисы',l:['Будь хитрее.','Не раскрывай каждый свой шаг.']},
 {id:'croc',t:'Мышление крокодила',l:['Терпеливо жди.','Действуй в нужный момент.']},
 {id:'bear',t:'Мышление медведя',l:['Сохраняй спокойствие, пока не придёт время действовать.']}
];
var START=Date.UTC(2026,11,23)/864e5; /* в этот день показывается первая карточка */
function dayKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function indexFor(d){var n=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5-START,k=CARDS.length;return ((n%k)+k)%k}
function shouldPop(o){return !o.off&&o.seen!==dayKey(o.now)}
var api={CARDS:CARDS,dayKey:dayKey,indexFor:indexFor,shouldPop:shouldPop};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BCWisdom=api;
})(typeof window!=='undefined'?window:this);
