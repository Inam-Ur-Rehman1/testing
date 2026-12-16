// Check narrative dependencies before generating frames. Visual review still checks the actual contacts.
const assert = require('node:assert/strict');
const {shots} = require('./plan.json');
const order = new Map(shots.map(([a,b,id]) => [id,[a,b]]));
function requires(rule, ...ids) {
  let previous = 0;
  for (const id of ids) {
    const [start,end] = order.get(id);
    assert(start >= previous && end > start, rule + ' ' + id);
    previous = end;
  }
  console.log(rule, ids.join(' -> '));
}
requires('Mute: establish the need, cost and gift', 'garage','wallet','sale','gift');
requires('Physics: chase and pass before collapse', 'chase','close','duel','line','slide','fist','rise');
requires('Motivation: witness sacrifice before training', 'dinner','hall','door','rain','return');
requires('Payoff: finish before thanking family', 'line','rise','parents','embrace');
