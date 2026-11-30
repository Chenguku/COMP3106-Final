const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];

function randomFromSeed(seed) {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateMaze(size, seed, loops) {
  const random = randomFromSeed(seed);
  const open = Array(size * size).fill(false);
  const start = size + 1;
  const goal = size * (size - 2) + size - 2;
  const stack = [start];
  open[start] = true;

  while (stack.length) {
    const cell = stack.at(-1);
    const x = cell % size;
    const y = Math.floor(cell / size);
    const choices = [];

    for (const [dx, dy] of directions) {
      const nextX = x + dx * 2;
      const nextY = y + dy * 2;
      const next = nextY * size + nextX;
      if (nextX > 0 && nextX < size - 1 && nextY > 0 && nextY < size - 1 && !open[next]) {
        choices.push([cell + dy * size + dx, next]);
      }
    }

    if (choices.length === 0) {
      stack.pop();
      continue;
    }

    const [wall, next] = choices[Math.floor(random() * choices.length)];
    open[wall] = true;
    open[next] = true;
    stack.push(next);
  }

  if (loops) {
    const walls = [];

    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const cell = y * size + x;
        if (!open[cell] && (x % 2 !== y % 2)) walls.push(cell);
      }
    }

    const openings = Math.ceil(walls.length * 0.16);
    for (let i = 0; i < openings; i++) {
      const index = Math.floor(random() * walls.length);
      open[walls[index]] = true;
      walls[index] = walls.at(-1);
      walls.pop();
    }
  }

  return { size, open, start, goal };
}

function neighbors({ size, open }, cell) {
  // The maze has a solid border, so these offsets cannot wrap into another row.
  return [cell - size, cell + 1, cell + size, cell - 1].filter((next) => open[next]);
}

function uninformedSearch(maze, depthFirst) {
  const frontier = [[maze.start, -1]];
  const parents = new Map();
  let head = 0;

  while (head < frontier.length) {
    const [cell, parent] = depthFirst ? frontier.pop() : frontier[head++];
    if (parents.has(cell)) continue;

    parents.set(cell, parent);
    if (cell === maze.goal) break;

    const adjacent = neighbors(maze, cell);
    if (depthFirst) adjacent.reverse();
    for (const next of adjacent) {
      if (!parents.has(next)) frontier.push([next, cell]);
    }
  }

  return { parents, expanded: Array.from(parents.keys()) };
}

function aStar(maze) {
  const { start, goal, size } = maze;
  const goalX = goal % size;
  const goalY = Math.floor(goal / size);
  const distance = (cell) => Math.abs(cell % size - goalX) + Math.abs(Math.floor(cell / size) - goalY);
  const frontier = new Set([start]);
  const costs = new Map([[start, 0]]);
  const parents = new Map([[start, -1]]);
  const expanded = [];

  while (frontier.size) {
    let cell;
    let bestScore = Infinity;
    let bestDistance = Infinity;

    for (const candidate of frontier) {
      const remaining = distance(candidate);
      const score = costs.get(candidate) + remaining;
      if (score < bestScore || (score === bestScore && remaining < bestDistance)) {
        cell = candidate;
        bestScore = score;
        bestDistance = remaining;
      }
    }

    frontier.delete(cell);
    expanded.push(cell);
    if (cell === goal) break;

    const nextCost = costs.get(cell) + 1;
    for (const next of neighbors(maze, cell)) {
      if (nextCost >= (costs.get(next) ?? Infinity)) continue;
      costs.set(next, nextCost);
      parents.set(next, cell);
      frontier.add(next);
    }
  }

  return { parents, expanded };
}

export function searchMaze(maze, algorithm) {
  const { parents, expanded } = algorithm === "astar" || algorithm === "fly"
    ? aStar(maze)
    : uninformedSearch(maze, algorithm === "dfs");
  const path = [];

  if (parents.has(maze.goal)) {
    for (let cell = maze.goal; cell !== -1; cell = parents.get(cell)) path.push(cell);
    path.reverse();
  }

  return { expanded, path };
}
