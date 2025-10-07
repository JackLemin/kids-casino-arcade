import * as tf from '@tensorflow/tfjs';

/**
 * AI-Powered Addiction Prevention System
 * Uses behavioral analysis and machine learning to detect and prevent gambling addiction patterns
 */
export class AddictionPreventionAI {
  constructor() {
    // Session tracking
    this.sessionStart = Date.now();
    this.behaviors = [];
    this.interventionHistory = [];
    
    // Behavioral metrics
    this.metrics = {
      totalSpins: 0,
      totalLosses: 0,
      totalWins: 0,
      consecutiveLosses: 0,
      consecutiveWins: 0,
      sessionDuration: 0,
      avgBetAfterLoss: 0,
      avgBetAfterWin: 0,
      rapidPlayCount: 0,
      tokenVelocity: 0, // tokens spent per minute
      lowestTokenBalance: 100,
      biggestLossStreak: 0,
      timesBelowInitialBalance: 0,
    };
    
    // Risk thresholds (calibrated for children)
    this.thresholds = {
      maxSessionMinutes: 20, // Maximum continuous play time
      maxConsecutiveLosses: 5, // Trigger after 5 losses in a row
      rapidPlayThreshold: 10, // 10 plays within 2 minutes
      highVelocityThreshold: 30, // 30 tokens per minute
      mandatoryBreakMinutes: 5, // Break duration after intervention
      criticalRiskScore: 70, // Score above 70 triggers intervention
    };
    
    // Current state
    this.riskScore = 0;
    this.coolingOffUntil = null;
    this.mandatoryBreakUntil = null;
    this.lastPlayTime = null;
    this.recentPlayTimes = [];
    
    // Initialize ML model for pattern recognition
    this.initModel();
  }
  
  initModel() {
    // Neural network to predict addiction risk patterns
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({ units: 16, inputShape: [8], activation: 'relu' }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 8, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'sigmoid' }) // Risk probability 0-1
      ]
    });
    
    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });
  }
  
  /**
   * Record a gameplay event
   */
  recordPlay(event) {
    const now = Date.now();
    const timeSinceLastPlay = this.lastPlayTime ? now - this.lastPlayTime : 0;
    
    this.behaviors.push({
      timestamp: now,
      type: event.type, // 'win', 'loss', 'bet'
      amount: event.amount,
      tokenBalance: event.tokenBalance,
      timeSinceLastPlay
    });
    
    // Keep only last 100 behaviors
    if (this.behaviors.length > 100) {
      this.behaviors.shift();
    }
    
    this.lastPlayTime = now;
    this.recentPlayTimes.push(now);
    
    // Keep only plays from last 2 minutes for rapid play detection
    this.recentPlayTimes = this.recentPlayTimes.filter(t => now - t < 120000);
    
    // Update metrics
    this.updateMetrics(event);
    
    // Calculate risk score
    this.calculateRiskScore();
  }
  
  /**
   * Update behavioral metrics
   */
  updateMetrics(event) {
    this.metrics.sessionDuration = (Date.now() - this.sessionStart) / 60000; // minutes
    this.metrics.totalSpins++;
    
    if (event.type === 'loss') {
      this.metrics.totalLosses++;
      this.metrics.consecutiveLosses++;
      this.metrics.consecutiveWins = 0;
      this.metrics.biggestLossStreak = Math.max(
        this.metrics.biggestLossStreak,
        this.metrics.consecutiveLosses
      );
    } else if (event.type === 'win') {
      this.metrics.totalWins++;
      this.metrics.consecutiveWins++;
      this.metrics.consecutiveLosses = 0;
    }
    
    // Detect loss chasing (increasing bets after losses)
    const recentBehaviors = this.behaviors.slice(-5);
    const lossBehaviors = recentBehaviors.filter(b => b.type === 'loss');
    if (lossBehaviors.length >= 3) {
      const avgBet = recentBehaviors.reduce((sum, b) => sum + b.amount, 0) / recentBehaviors.length;
      this.metrics.avgBetAfterLoss = avgBet;
    }
    
    // Calculate token velocity (spending rate)
    if (this.metrics.sessionDuration > 0) {
      const totalSpent = this.behaviors.reduce((sum, b) => 
        b.type === 'bet' ? sum + b.amount : sum, 0
      );
      this.metrics.tokenVelocity = totalSpent / this.metrics.sessionDuration;
    }
    
    // Track lowest balance
    this.metrics.lowestTokenBalance = Math.min(
      this.metrics.lowestTokenBalance,
      event.tokenBalance
    );
    
    // Rapid play detection
    if (this.recentPlayTimes.length >= this.thresholds.rapidPlayThreshold) {
      this.metrics.rapidPlayCount++;
    }
  }
  
  /**
   * Calculate addiction risk score (0-100)
   * Uses weighted scoring based on multiple behavioral factors
   */
  calculateRiskScore() {
    let score = 0;
    
    // Factor 1: Session duration (0-20 points)
    const sessionRatio = Math.min(this.metrics.sessionDuration / this.thresholds.maxSessionMinutes, 1);
    score += sessionRatio * 20;
    
    // Factor 2: Loss chasing behavior (0-25 points)
    const lossStreakRatio = Math.min(this.metrics.consecutiveLosses / this.thresholds.maxConsecutiveLosses, 1);
    score += lossStreakRatio * 25;
    
    // Factor 3: Rapid play pattern (0-20 points)
    if (this.recentPlayTimes.length >= this.thresholds.rapidPlayThreshold) {
      score += 20;
    } else {
      score += (this.recentPlayTimes.length / this.thresholds.rapidPlayThreshold) * 20;
    }
    
    // Factor 4: Token velocity (spending too fast) (0-15 points)
    const velocityRatio = Math.min(this.metrics.tokenVelocity / this.thresholds.highVelocityThreshold, 1);
    score += velocityRatio * 15;
    
    // Factor 5: Win/loss ratio (0-10 points)
    if (this.metrics.totalSpins > 0) {
      const lossRatio = this.metrics.totalLosses / this.metrics.totalSpins;
      score += lossRatio * 10;
    }
    
    // Factor 6: Token depletion (0-10 points)
    if (this.metrics.lowestTokenBalance < 20) {
      score += 10;
    } else if (this.metrics.lowestTokenBalance < 50) {
      score += 5;
    }
    
    this.riskScore = Math.min(Math.round(score), 100);
    return this.riskScore;
  }
  
  /**
   * Use ML model to predict addiction risk
   */
  async predictRisk() {
    if (this.behaviors.length < 10) {
      return this.riskScore / 100; // Fallback to rule-based score
    }
    
    // Prepare features for the model
    const features = [
      this.metrics.sessionDuration / 30, // Normalized to 30 minutes
      this.metrics.consecutiveLosses / 10,
      this.metrics.tokenVelocity / 50,
      this.recentPlayTimes.length / 20,
      this.metrics.totalLosses / (this.metrics.totalSpins || 1),
      this.metrics.biggestLossStreak / 10,
      this.metrics.lowestTokenBalance / 100,
      this.metrics.rapidPlayCount / 5
    ];
    
    const input = tf.tensor2d([features]);
    const prediction = this.model.predict(input);
    const riskProbability = (await prediction.data())[0];
    
    input.dispose();
    prediction.dispose();
    
    return riskProbability;
  }
  
  /**
   * Check if intervention is needed
   */
  shouldIntervene() {
    const now = Date.now();
    
    // Check if still in mandatory break
    if (this.mandatoryBreakUntil && now < this.mandatoryBreakUntil) {
      return {
        block: true,
        type: 'mandatory_break',
        message: 'Taking a healthy break! Come back in a few minutes.',
        timeRemaining: Math.ceil((this.mandatoryBreakUntil - now) / 1000)
      };
    }
    
    // Session duration check
    if (this.metrics.sessionDuration >= this.thresholds.maxSessionMinutes) {
      return {
        block: true,
        type: 'session_limit',
        message: `You've been playing for ${Math.round(this.metrics.sessionDuration)} minutes. Time for a break!`,
        recommendation: 'Take a 5-minute break to rest your eyes and stretch.'
      };
    }
    
    // Loss chasing detection
    if (this.metrics.consecutiveLosses >= this.thresholds.maxConsecutiveLosses) {
      return {
        block: true,
        type: 'loss_chasing',
        message: 'Looks like luck isn\'t on your side right now.',
        recommendation: 'Remember: Gambling games are based on chance, not skill. Take a break!',
        educational: true
      };
    }
    
    // Rapid play detection
    if (this.recentPlayTimes.length >= this.thresholds.rapidPlayThreshold) {
      return {
        block: true,
        type: 'rapid_play',
        message: 'Whoa! You\'re playing too fast!',
        recommendation: 'Slow down and think before each play. This is for fun, not a race!',
        educational: true
      };
    }
    
    // High risk score
    if (this.riskScore >= this.thresholds.criticalRiskScore) {
      return {
        block: true,
        type: 'high_risk',
        message: 'Time for a healthy gaming break!',
        recommendation: 'Remember: These games are just for fun. Real value comes from learning and having fun responsibly!',
        educational: true
      };
    }
    
    // Warning threshold (60-69 score)
    if (this.riskScore >= 60) {
      return {
        block: false,
        type: 'warning',
        message: '⚠️ Remember to play responsibly!',
        recommendation: 'Take breaks often and remember these are games of chance.'
      };
    }
    
    return null; // No intervention needed
  }
  
  /**
   * Apply intervention
   */
  applyIntervention(intervention) {
    const now = Date.now();
    
    this.interventionHistory.push({
      timestamp: now,
      type: intervention.type,
      riskScore: this.riskScore
    });
    
    // Apply mandatory break for blocking interventions
    if (intervention.block) {
      const breakDuration = this.thresholds.mandatoryBreakMinutes * 60 * 1000;
      this.mandatoryBreakUntil = now + breakDuration;
    }
  }
  
  /**
   * Get educational content based on behavior
   */
  getEducationalContent() {
    const content = [
      {
        title: 'Understanding Probability',
        message: 'Each spin is independent! Past results don\'t affect future outcomes.',
        icon: '📊'
      },
      {
        title: 'Healthy Gaming Habits',
        message: 'Set time limits, take breaks, and remember it\'s just for fun!',
        icon: '💚'
      },
      {
        title: 'The House Edge',
        message: 'Games are designed to be challenging. Winning isn\'t guaranteed!',
        icon: '🏠'
      },
      {
        title: 'Loss Chasing',
        message: 'Trying to win back losses usually leads to more losses. Take a break instead!',
        icon: '🛑'
      },
      {
        title: 'Smart Play',
        message: 'Set a budget and stick to it. When you hit your limit, stop playing!',
        icon: '🧠'
      }
    ];
    
    // Return content based on current behavior
    if (this.metrics.consecutiveLosses >= 3) {
      return content[3]; // Loss chasing
    } else if (this.recentPlayTimes.length >= 8) {
      return content[1]; // Healthy habits
    } else if (this.metrics.sessionDuration >= 15) {
      return content[1]; // Healthy habits
    }
    
    return content[Math.floor(Math.random() * content.length)];
  }
  
  /**
   * Reset session (for new game session)
   */
  resetSession() {
    this.sessionStart = Date.now();
    this.behaviors = [];
    this.metrics = {
      totalSpins: 0,
      totalLosses: 0,
      totalWins: 0,
      consecutiveLosses: 0,
      consecutiveWins: 0,
      sessionDuration: 0,
      avgBetAfterLoss: 0,
      avgBetAfterWin: 0,
      rapidPlayCount: 0,
      tokenVelocity: 0,
      lowestTokenBalance: 100,
      biggestLossStreak: 0,
      timesBelowInitialBalance: 0,
    };
    this.riskScore = 0;
    this.recentPlayTimes = [];
  }
  
  /**
   * Get analytics summary
   */
  getAnalytics() {
    return {
      riskScore: this.riskScore,
      riskLevel: this.getRiskLevel(),
      metrics: this.metrics,
      interventionCount: this.interventionHistory.length,
      isInBreak: this.mandatoryBreakUntil && Date.now() < this.mandatoryBreakUntil,
      breakTimeRemaining: this.mandatoryBreakUntil 
        ? Math.max(0, Math.ceil((this.mandatoryBreakUntil - Date.now()) / 1000))
        : 0
    };
  }
  
  /**
   * Get risk level category
   */
  getRiskLevel() {
    if (this.riskScore < 30) return 'low';
    if (this.riskScore < 60) return 'moderate';
    if (this.riskScore < 70) return 'high';
    return 'critical';
  }
  
  /**
   * Check if currently in mandatory break
   */
  isInMandatoryBreak() {
    return this.mandatoryBreakUntil && Date.now() < this.mandatoryBreakUntil;
  }
  
  /**
   * Get positive reinforcement messages for healthy play
   */
  getPositiveReinforcement() {
    const messages = [
      '🌟 Great job playing responsibly!',
      '✨ You\'re taking good breaks - keep it up!',
      '🎮 Healthy gaming habits!',
      '💪 Smart play! You know when to take breaks.',
      '🏆 Responsible gaming champion!'
    ];
    
    // Show positive messages for low risk scores
    if (this.riskScore < 30 && this.metrics.totalSpins > 5) {
      return messages[Math.floor(Math.random() * messages.length)];
    }
    
    return null;
  }
}

/**
 * Statistical analysis helper functions
 */
export const AddictionAnalytics = {
  /**
   * Calculate moving average of token balance
   */
  calculateMovingAverage(values, window = 5) {
    if (values.length < window) return values;
    
    const result = [];
    for (let i = 0; i < values.length; i++) {
      const start = Math.max(0, i - window + 1);
      const slice = values.slice(start, i + 1);
      const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
      result.push(avg);
    }
    return result;
  },
  
  /**
   * Detect anomalies in play pattern using standard deviation
   */
  detectAnomalies(values, threshold = 2) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    
    return values.map(val => Math.abs(val - mean) > threshold * stdDev);
  },
  
  /**
   * Calculate entropy of play pattern (randomness measure)
   */
  calculateEntropy(sequence) {
    const frequencies = {};
    sequence.forEach(item => {
      frequencies[item] = (frequencies[item] || 0) + 1;
    });
    
    const total = sequence.length;
    let entropy = 0;
    
    for (const freq of Object.values(frequencies)) {
      const probability = freq / total;
      entropy -= probability * Math.log2(probability);
    }
    
    return entropy;
  }
};
