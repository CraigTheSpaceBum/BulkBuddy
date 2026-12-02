#!/usr/bin/env node
'use strict';

// Regression checks for the Workout Builder, Exercise Log and exercise guide pages.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
if (!scripts.length) throw new Error('No inline app script found.');
const source = scripts[scripts.length - 1][1];
new vm.Script(source, { filename: 'index.html:inline-script' });

function assert(value, message) {
  if (!value) throw new Error(message);
}
function extractFunction(name) {
  const match = source.match(new RegExp('function ' + name + '\\s*\\([^)]*\\)\\s*\\{'));
  if (!match) throw new Error('Missing function: ' + name);
  const start = match.index, opening = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = opening; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '\`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function: ' + name);
}
const context = { Math, Number, String, RegExp, Object, Array, LIB: { Back: 'Dumbbell row|Pull-ups', Chest: 'Push-ups' } };
vm.createContext(context);
for (const name of ['defaultPlanExercise', 'exerciseCalories', 'exerciseCategory']) {
  vm.runInContext(extractFunction(name), context, { filename: name + '.js' });
}

// Navigation is split into three distinct Fitness routes.
assert(source.includes("['FITNESS',['builder','elog','lib']]"),
  'Fitness sidebar does not expose Workout Builder, Exercise Log and Exercise Library separately.');
assert(source.includes("builder:['Workout Builder','🏋']") && source.includes("elog:['Exercise Log','📝']"),
  'Workout Builder and Exercise Log labels are missing.');
assert(source.includes('R.builder=()=>') && source.includes('R.elog=()=>') && source.includes('R.lib=()=>'),
  'One of the three Fitness page renderers is missing.');

// The Builder stores a rest period for every exercise and exposes editable values.
assert(source.includes('rest:hold?45:cardio?60:heavy?180:90'),
  'New exercises do not receive a default rest interval.');
assert(source.includes('data-plan-field="rest"') && source.includes('Rest between sets'),
  'Workout Builder is missing the per-exercise rest selector.');
assert(source.includes('data-act="startWorkout"') && source.includes('data-act="completeWorkout"'),
  'Workout session start / finish controls are missing.');
assert(source.includes("sv('workoutPlans'") && source.includes("sv('workoutDraft'"),
  'Workout plans are not persisted locally.');
assert(source.includes("data-n=\"'+(+x.rest||90)+'\""),
  'Active workout does not use its configured rest duration.');

// The Exercise Library includes search and opens a full detail page.
assert(source.includes('id="exerciseSearch"') && source.includes('exerciseQuery.trim().toLowerCase()'),
  'Exercise Library search is missing.');
assert(source.includes('data-act="openExercise"') && source.includes('function exerciseGuideHtml(name)'),
  'Exercises do not open their detail guide page.');
assert(source.includes('"Push-ups":{') && source.includes('WDIpL0pjun0') &&
  source.includes('youtube-nocookie.com/embed/'),
  'Push-up guide does not include its embedded video.');
for (const required of ['How to do ','Common mistakes and fixes','Primary movers','Secondary / assisting muscles','Stabilizers',
  'Correct form','Incorrect form','Estimated energy use','MET estimate','Suggested rest between sets']) {
  assert(source.includes(required), 'Exercise guide is missing: ' + required);
}
assert(source.includes('imageUrl:"https://caliberstrong.com/wp-content/uploads/2020/04/push-up-muscle-groups.jpg"'),
  'Push-up muscle illustration is missing.');
assert(source.includes('acefitness.org/resources/everyone/exercise-library/41/push-up/'),
  'Push-up professional technique reference is missing.');
assert(source.includes('pacompendium.com/conditioning-exercise/'),
  'MET energy estimate source link is missing.');

// The fallback guide ensures every library item can open a useful guide.
assert(source.includes('function exerciseGuide(name)') &&
  source.includes("videoSearch:name+' proper form exercise tutorial'"),
  'Generic exercise guide fallback is missing.');

// Unit test for the MET-based calorie estimate: 70 kg for 10 minutes.
const moderate = context.exerciseCalories(70, 10, 'moderate', { metModerate: 3.8, metVigorous: 7.5 });
const vigorous = context.exerciseCalories(70, 10, 'vigorous', { metModerate: 3.8, metVigorous: 7.5 });
assert(moderate.kcal === Math.round(3.8 * 3.5 * 70 / 200 * 10), 'Moderate calorie estimate is incorrect.');
assert(vigorous.kcal === Math.round(7.5 * 3.5 * 70 / 200 * 10), 'Vigorous calorie estimate is incorrect.');
assert(moderate.met === 3.8 && vigorous.met === 7.5, 'MET intensity was not retained.');

assert(context.exerciseCategory('Dumbbell rows') === 'Back',
  'Plural exercise name should resolve to its correct library category.');
assert(context.exerciseCategory('Push-up') === 'Chest',
  'Singular exercise name should resolve to its correct library category.');

const strength = context.defaultPlanExercise('Bench press');
const timed = context.defaultPlanExercise('Plank');
assert(strength.rest === 180 && strength.kind === 'reps', 'Heavy compound lifts should default to 180s rest and rep-based work.');
const accessory = context.defaultPlanExercise('Lateral raise');
assert(accessory.rest === 90, 'Accessory strength exercises should default to 90s rest.');
assert(timed.rest === 45 && timed.kind === 'time', 'Timed core / hold exercises should default to 45s rest and time-based work.');

console.log(JSON.stringify({
  syntax: 'pass',
  splitFitnessRoutes: 'pass',
  configurableWorkoutRest: 'pass',
  savedWorkoutPlans: 'pass',
  sessionLogging: 'pass',
  searchableExerciseLibrary: 'pass',
  detailedExerciseGuides: 'pass',
  embeddedPushUpVideo: 'pass',
  muscleDiagramAndBreakdown: 'pass',
  calorieEstimate: 'pass',
  defaultRestRules: 'pass',
  moderate70kg10minKcal: moderate.kcal,
  vigorous70kg10minKcal: vigorous.kcal
}, null, 2));
