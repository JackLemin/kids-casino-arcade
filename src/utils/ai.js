import * as tf from '@tensorflow/tfjs';
import { create, all } from 'mathjs';
const math = create(all);

// Neural Network for pattern recognition
export class SlotNN {
  constructor() {
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({ units: 16, inputShape: [6], activation: 'relu' }),
        tf.layers.dense({ units: 8, activation: 'relu' }),
        tf.layers.dense({ units: 3, activation: 'softmax' })
      ]
    });
    
    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });
  }

  // Train the model with player history
  async train(playerHistory) {
    if (
      !playerHistory ||
      !Array.isArray(playerHistory.inputs) ||
      !Array.isArray(playerHistory.outputs) ||
      playerHistory.inputs.length === 0
    ) {
      return;
    }
    
    const xs = tf.tensor2d(playerHistory.inputs);
    const ys = tf.tensor2d(playerHistory.outputs.map(output => [
      output[0] / 6,
      output[1] / 6,
      output[2] / 6
    ]));
    
    await this.model.fit(xs, ys, {
      epochs: 50,
      batchSize: 32,
      shuffle: true
    });
    
    xs.dispose();
    ys.dispose();
  }

  // Predict next optimal symbols
  predict(currentState) {
    const input = tf.tensor2d([currentState], [1, 6]);
    const prediction = this.model.predict(input);
    return prediction.arraySync()[0];
  }
}

// Genetic Algorithm for symbol optimization
export class GeneticOptimizer {
  constructor(populationSize = 50) {
    this.populationSize = populationSize;
    this.population = this.initializePopulation();
  }

  initializePopulation() {
    return Array.from({ length: this.populationSize }, () => ({
      weights: Array.from({ length: 6 }, () => Math.random()),
      fitness: 0
    }));
  }

  // Fitness function based on player engagement and token balance
  calculateFitness(chromosome, playerStats) {
    const engagement = playerStats.spinsPerSession;
    const tokenBalance = playerStats.averageTokenBalance;
    const winRate = playerStats.winRate;
    
    return (engagement * 0.4) + (tokenBalance * 0.3) + (winRate * 0.3);
  }

  // Selection using tournament selection
  select() {
    const tournament = this.population
      .sort(() => 0.5 - Math.random())
      .slice(0, 5);
    return tournament.reduce((best, current) => 
      current.fitness > best.fitness ? current : best
    );
  }

  // Crossover between two parents
  crossover(parent1, parent2) {
    const crossoverPoint = Math.floor(Math.random() * parent1.weights.length);
    const child = {
      weights: [...parent1.weights],
      fitness: 0
    };
    
    for (let i = crossoverPoint; i < parent2.weights.length; i++) {
      child.weights[i] = parent2.weights[i];
    }
    return child;
  }

  // Mutation with adaptive rate
  mutate(chromosome, mutationRate = 0.1) {
    return {
      weights: chromosome.weights.map(weight =>
        Math.random() < mutationRate
          ? weight + (Math.random() - 0.5) * 0.2
          : weight
      ),
      fitness: 0
    };
  }

  // Evolve the population
  evolve(playerStats) {
    // Calculate fitness for current population
    this.population.forEach(chromosome => {
      chromosome.fitness = this.calculateFitness(chromosome, playerStats);
    });

    // Create new population
    const newPopulation = [];
    while (newPopulation.length < this.populationSize) {
      const parent1 = this.select();
      const parent2 = this.select();
      let child = this.crossover(parent1, parent2);
      child = this.mutate(child);
      newPopulation.push(child);
    }

    this.population = newPopulation;
    return this.getBestChromosome();
  }

  getBestChromosome() {
    return this.population.reduce((best, current) =>
      current.fitness > best.fitness ? current : best
    );
  }
}

// A* Pathfinding for optimal reward paths
export class DiceAI {
  constructor() {
    // Initialize with a simple pattern recognition model
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({ units: 12, inputShape: [4], activation: 'relu' }),
        tf.layers.dense({ units: 8, activation: 'relu' }),
        tf.layers.dense({ units: 6, activation: 'softmax' })
      ]
    });
    
    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });
    
    this.history = [];
    this.difficultyLevel = 1; // 1 to 3
    this.winStreak = 0;
    this.loseStreak = 0;
    
    // Initialize pattern memory
    this.patternMemory = new Array(6).fill(0);
  }
  
  // Add a game result to history
  addToHistory(playerGuess, actualRoll, wasCorrect) {
    this.history.push({
      guess: playerGuess,
      actual: actualRoll,
      correct: wasCorrect,
      timestamp: Date.now()
    });
    
    if (this.history.length > 100) {
      this.history.shift(); // Keep last 100 games
    }
    
    // Update streaks
    if (wasCorrect) {
      this.winStreak++;
      this.loseStreak = 0;
    } else {
      this.loseStreak++;
      this.winStreak = 0;
    }
    
    // Update pattern memory
    this.patternMemory[actualRoll - 1]++;
  }
  
  // Train model on player history
  async train() {
    if (this.history.length < 5) return;
    
    const recent = this.history.slice(-20);
    const inputs = recent.map(h => [
      h.guess / 6,
      h.actual / 6,
      this.difficultyLevel / 3,
      this.winStreak / 5 // Normalize win streak
    ]);
    
    const outputs = recent.map(h => {
      const out = new Array(6).fill(0);
      out[h.actual - 1] = 1;
      return out;
    });
    
    const xs = tf.tensor2d(inputs);
    const ys = tf.tensor2d(outputs);
    
    await this.model.fit(xs, ys, {
      epochs: 15,
      batchSize: 4,
      shuffle: true
    });
    
    xs.dispose();
    ys.dispose();
  }
  
  // Get next roll based on difficulty, learning, and player pattern
  async getNextRoll(playerGuess) {
    const input = tf.tensor2d([
      [playerGuess / 6, 0.5, this.difficultyLevel / 3, this.winStreak / 5]
    ]);

    const prediction = this.model.predict(input);
    const probabilities = await prediction.array();
    input.dispose();
    prediction.dispose();

    // Analyze player's recent guesses to bias the roll
    const recentGuesses = this.history.slice(-10).map(h => h.guess);
    const guessFreq = [0, 0, 0, 0, 0, 0];
    recentGuesses.forEach(g => guessFreq[g - 1]++);

    // Apply difficulty bias with stronger effects
    const adjustedProbs = probabilities[0].map((p, i) => {
      const diff = Math.abs(i + 1 - playerGuess);
      let difficultyMod;

      switch(this.difficultyLevel) {
        case 1: // Easy - favor numbers far from guess
          difficultyMod = 1 / Math.sqrt(diff + 1);
          // Make it easier: avoid player's most frequent guesses
          difficultyMod *= 1 + guessFreq[i] / 20;
          break;
        case 2: // Medium - moderate bias
          difficultyMod = 1 / (diff + 1);
          break;
        case 3: // Hard - strong bias towards numbers near guess
          difficultyMod = 1 / (diff * diff + 1);
          // Make it harder: favor player's most frequent guesses
          difficultyMod *= 2 - (guessFreq[i] / 10);
          break;
        default:
          difficultyMod = 1;
      }

      return p * difficultyMod;
    });

    // Convert to probabilities
    const sum = adjustedProbs.reduce((a, b) => a + b, 0);
    const normalizedProbs = adjustedProbs.map(p => p / sum);

    // Choose roll based on probabilities
    const rand = Math.random();
    let cumSum = 0;
    for (let i = 0; i < normalizedProbs.length; i++) {
      cumSum += normalizedProbs[i];
      if (rand <= cumSum) return i + 1;
    }
    return 6;
  }
  
  // Update difficulty based on player skill and recent performance
  updateDifficulty() {
    // Need at least 5 games to start adjusting difficulty
    const recent = this.history.slice(-8);
    if (recent.length < 5) return;

    const winCount = recent.filter(h => h.correct).length;
    const nearMissCount = recent.filter(h => !h.correct && Math.abs(h.guess - h.actual) === 1).length;
    const lossCount = recent.length - winCount - nearMissCount;
    const winRate = winCount / recent.length;
    const nearMissRate = nearMissCount / recent.length;

    // Player skill metric: more correct & near-miss = higher skill
    const skill = winRate + 0.5 * nearMissRate;
    this.playerSkill = skill;

    // Difficulty adjustment: smooth, not just up/down by 1
    if (skill > 0.65) {
      this.difficultyLevel = 3;
    } else if (skill > 0.35) {
      this.difficultyLevel = 2;
    } else {
      this.difficultyLevel = 1;
    }
  }
  
  // Get a smart suggestion for the next guess
  getSuggestion() {
    // Use recent history to predict what the player is likely to pick next
    if (this.history.length > 0) {
      const recentGuesses = this.history.slice(-10).map(h => h.guess);
      const guessFreq = [0, 0, 0, 0, 0, 0];
      recentGuesses.forEach(g => guessFreq[g - 1]++);
      // Suggest the number the player picks least often (to challenge them)
      const minFreq = Math.min(...guessFreq);
      const suggestions = guessFreq
        .map((freq, i) => ({ number: i + 1, freq }))
        .filter(s => s.freq === minFreq);
      return suggestions[Math.floor(Math.random() * suggestions.length)].number;
    }
    // Fallback to random suggestion
    return Math.floor(Math.random() * 6) + 1;
  }
}

export class RewardPathfinder {
  constructor(gridSize = 5) {
    this.gridSize = gridSize;
    this.grid = this.initializeGrid();
  }

  initializeGrid() {
    return Array.from({ length: this.gridSize }, () =>
      Array.from({ length: this.gridSize }, () => ({
        reward: Math.random() * 100,
        visited: false,
        f: Infinity,
        g: Infinity,
        h: 0,
        parent: null
      }))
    );
  }

  // Heuristic function - Manhattan distance
  heuristic(pos, goal) {
    return Math.abs(pos.x - goal.x) + Math.abs(pos.y - goal.y);
  }

  // Get valid neighbors
  getNeighbors(pos) {
    const neighbors = [];
    const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    
    for (const [dx, dy] of directions) {
      const newX = pos.x + dx;
      const newY = pos.y + dy;
      
      if (newX >= 0 && newX < this.gridSize &&
          newY >= 0 && newY < this.gridSize) {
        neighbors.push({ x: newX, y: newY });
      }
    }
    
    return neighbors;
  }

  // Find optimal path using A*
  findOptimalPath(start, goal) {
    const openSet = [start];
    this.grid[start.x][start.y].g = 0;
    this.grid[start.x][start.y].f = this.heuristic(start, goal);

    while (openSet.length > 0) {
      // Find node with lowest f value
      const current = openSet.reduce((min, pos) =>
        this.grid[pos.x][pos.y].f < this.grid[min.x][min.y].f ? pos : min
      );

      if (current.x === goal.x && current.y === goal.y) {
        return this.reconstructPath(current);
      }

      openSet.splice(openSet.indexOf(current), 1);
      this.grid[current.x][current.y].visited = true;

      for (const neighbor of this.getNeighbors(current)) {
        if (this.grid[neighbor.x][neighbor.y].visited) continue;

        const tentativeG = this.grid[current.x][current.y].g +
          this.grid[neighbor.x][neighbor.y].reward;

        if (!openSet.some(pos => pos.x === neighbor.x && pos.y === neighbor.y)) {
          openSet.push(neighbor);
        } else if (tentativeG >= this.grid[neighbor.x][neighbor.y].g) {
          continue;
        }

        this.grid[neighbor.x][neighbor.y].parent = current;
        this.grid[neighbor.x][neighbor.y].g = tentativeG;
        this.grid[neighbor.x][neighbor.y].h = this.heuristic(neighbor, goal);
        this.grid[neighbor.x][neighbor.y].f = 
          this.grid[neighbor.x][neighbor.y].g + 
          this.grid[neighbor.x][neighbor.y].h;
      }
    }

    return null; // No path found
  }

  reconstructPath(current) {
    const path = [];
    let node = current;
    
    while (node !== null) {
      path.unshift({
        position: { x: node.x, y: node.y },
        reward: this.grid[node.x][node.y].reward
      });
      node = this.grid[node.x][node.y].parent;
    }
    
    return path;
  }
}
