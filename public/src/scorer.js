export function calculate(items, values) {
 const breakdown=items.map(item=>{const raw=Number(values[item.id]??0);if(!Number.isInteger(raw)||raw<0||raw>item.max)throw new Error('Count is out of range');return {...item,count:raw,subtotal:raw*item.points};});
 return {breakdown,total:breakdown.reduce((sum,item)=>sum+item.subtotal,0)};
}

const colors = ['red', 'blue', 'yellow'];
const alliances = ['red', 'blue'];
const levels = ['floor', 'l1', 'l2', 'l3', 'l4'];
const toggleOptions = ['neutral', 'red', 'blue'];
const autonomousOptions = ['none', 'red', 'blue', 'tie'];

function count(values, key, max) {
  const n = values[key] ?? 0;
  if (!Number.isInteger(n) || n < 0 || n > max) {
    throw new Error('Count is out of range');
  }
  return n;
}

function choice(values, key, options) {
  const value = values[key] ?? options[0];
  if (!options.includes(value)) throw new Error('Invalid selection');
  return value;
}

export function scoreFields(game, rules) {
  if (game === 'V5RC') {
    return [
      ...alliances.map(color => ({
        id: color + 'Pins', label: color + ' visible pin halves',
        max: rules.limits[color]
      })),
      ...rules.quadrants.map((label, i) => ({
        id: 'yellow' + i, label: label + ' yellow pin halves',
        max: rules.limits.yellow
      })),
      {id: 'yellowMidfield', label: 'Midfield yellow pin halves', max: rules.limits.yellow},
      ...alliances.map(color => ({
        id: color + 'Robots', label: color + ' robots in Midfield',
        max: rules.limits.robots
      }))
    ];
  }
  return levels.flatMap(level =>
    (level === 'l4' ? ['yellow'] : colors).map(color => ({
      id: level + '_' + color, label: level + ' ' + color,
      max: rules.limits[color]
    }))
  );
}

export function calculateMatch(game, rules, values = {}) {
  if (!['V5RC', 'IQ'].includes(game)) throw new Error('Unknown game');
  const fields = scoreFields(game, rules);
  const counts = Object.fromEntries(fields.map(field => [
    field.id, count(values, field.id, field.max)
  ]));
  if (game === 'V5RC') {
    const yellow = {red: 0, blue: 0, neutral: 0};
    let usedYellow = counts.yellowMidfield;
    rules.quadrants.forEach((_, i) => {
      const n = counts['yellow' + i];
      usedYellow += n;
      yellow[choice(values, 'toggle' + i, toggleOptions)] += n;
    });
    if (usedYellow > rules.limits.yellow) throw new Error('Yellow pin-half limit exceeded');
    const winner = counts.redRobots === counts.blueRobots ? 'neutral'
      : counts.redRobots > counts.blueRobots ? 'red' : 'blue';
    yellow[winner] += counts.yellowMidfield;
    const auto = choice(values, 'autonomous', autonomousOptions);
    const breakdown = Object.fromEntries(alliances.map(color => {
      const parts = {
        colored: counts[color + 'Pins'] * rules.points.alliancePin,
        yellow: yellow[color] * rules.points.yellowPin,
        midfield: counts[color + 'Robots'] * rules.points.midfield,
        autonomous: auto === 'tie' ? rules.points.autonomous / 2
          : auto === color ? rules.points.autonomous : 0
      };
      return [color, {...parts, total: Object.values(parts).reduce((a, b) => a + b, 0)}];
    }));
    return {red: breakdown.red.total, blue: breakdown.blue.total, breakdown,
      usedYellow, unownedYellow: yellow.neutral};
  }

  if ((values.l4_red ?? 0) !== 0 || (values.l4_blue ?? 0) !== 0) {
    throw new Error('Level 4 accepts yellow bags only');
  }
  const used = {red: 0, blue: 0, yellow: 0};
  const breakdown = levels.map(level => {
    let bags = 0;
    for (const color of colors) {
      const n = counts[level + '_' + color] ?? 0;
      used[color] += n;
      bags += n;
    }
    return {level, bags, subtotal: bags * rules.points[level]};
  });
  const totalBags = Object.values(used).reduce((a, b) => a + b, 0);
  if (colors.some(color => used[color] > rules.limits[color]) || totalBags > rules.limits.total) {
    throw new Error('Bean bag limit exceeded');
  }
  return {total: breakdown.reduce((sum, row) => sum + row.subtotal, 0), breakdown, used, totalBags};
}
