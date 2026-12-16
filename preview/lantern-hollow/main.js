import { createWorld } from './world.js';

const heroes = [
  { name: 'Scout', skill: 'Finds hidden trails and a bonus map fragment.', haul: '20 Gold and a map fragment' },
  { name: 'Guardian', skill: 'Protects the party and brings back extra Gold.', haul: '35 Gold' },
  { name: 'Keeper', skill: 'Reads old seals to recover a rune.', haul: '20 Gold and a rune' },
];
const routes = [
  { name: 'Glowcap Grove', detail: 'Search the luminous forest for a rare lantern.', loot: 'Glowcap lantern' },
  { name: 'Sealed Gallery', detail: 'Explore the buried vault for a lost prism.', loot: 'Sky prism' },
];
const responses = [
  { name: 'Protect the fields', detail: 'Farmers save the harvest while neighbours rally.' },
  { name: 'Rally at the square', detail: 'Everyone joins in to drive the monsters out faster.' },
];
const panel = document.querySelector('section');
const heading = document.querySelector('h1');
const prompt = document.querySelector('#prompt');
const title = document.querySelector('h2');
const description = document.querySelector('#description');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const action = document.querySelector('#action');

async function start() {
  const show = await createWorld(document.querySelector('canvas'));
  let phase = 'recruit';
  let hero = 1;
  let route = 0;
  let choice = 0;
  let response = null;
  let timer;

  function render() {
    show(phase, hero, route, response);
    heading.textContent = ['raid', 'return'].includes(phase) ? 'Sunmeadow' : 'Lantern Hollow';
    prev.hidden = next.hidden = phase === 'explore' || phase === 'return';
    if (phase === 'recruit') {
      prompt.textContent = 'Choose your first hero';
      title.textContent = heroes[hero].name;
      description.textContent = heroes[hero].skill;
      action.textContent = 'Recruit ' + heroes[hero].name;
    } else if (phase === 'route') {
      prompt.textContent = heroes[hero].name + ' and farmer · Choose a route';
      title.textContent = routes[route].name;
      description.textContent = routes[route].detail;
      action.textContent = 'Send party';
    } else if (phase === 'explore') {
      heading.textContent = routes[route].name;
      prompt.textContent = 'The party found a hidden chamber';
      title.textContent = 'Star Vault';
      description.textContent = 'The chest is secure. A warning bell rings back home!';
      action.textContent = 'Check on Sunmeadow';
    } else if (phase === 'raid') {
      prompt.textContent = 'Monsters at the gate! Your party is away.';
      title.textContent = responses[choice].name;
      description.textContent = responses[choice].detail;
      action.textContent = 'Rally villagers';
    } else {
      prompt.textContent = 'Town safe · Party returned';
      title.textContent = routes[route].loot;
      description.textContent = heroes[hero].haul
        + (response === 0 ? ' · Harvest saved' : ' · Early victory');
      action.textContent = 'Play again';
    }
  }

  function cycle(step) {
    if (phase === 'recruit') hero = (hero + step + heroes.length) % heroes.length;
    else if (phase === 'route') route = 1 - route;
    else if (phase === 'raid') choice = 1 - choice;
    render();
  }
  function defend() {
    clearTimeout(timer);
    response = choice;
    show('raid', hero, route, response);
    panel.hidden = true;
    prompt.textContent = 'The villagers drove them away!';
    timer = setTimeout(() => {
      phase = 'return';
      panel.hidden = false;
      render();
    }, response === 0 ? 2600 : 1600);
  }
  prev.onclick = () => cycle(-1);
  next.onclick = () => cycle(1);
  action.onclick = () => {
    if (phase === 'raid') return defend();
    if (phase === 'recruit') phase = 'route';
    else if (phase === 'route') phase = 'explore';
    else if (phase === 'explore') {
      phase = 'raid';
      timer = setTimeout(defend, 15000);
    } else {
      phase = 'recruit';
      response = null;
      choice = 0;
    }
    render();
  };
  render();
  panel.hidden = false;
}

start().catch(error => {
  console.error(error);
  prompt.textContent = 'Unable to load the scene. Check WebGL and reload.';
});
