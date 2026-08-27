import Redis from 'ioredis';
import { config } from '../config.js';

let redis = null;
let isConnected = false;

// In-memory fallback datastore for standalone / preview execution
const memoryStore = {
  hashes: new Map(),
  sets: new Map(),
  sortedSets: new Map(),
  lists: new Map(),
  strings: new Map()
};

try {
  redis = new Redis(config.redisUrl, {
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => (times > 3 ? null : Math.min(times * 100, 1000)),
    lazyConnect: true
  });

  redis.on('connect', () => {
    isConnected = true;
    console.log('[Redis] Connected successfully to Redis cluster/instance');
  });

  redis.on('error', (err) => {
    isConnected = false;
  });

  redis.connect().catch(() => {
    isConnected = false;
  });
} catch (e) {
  isConnected = false;
}

export const redisClient = {
  isAvailable: () => isConnected,

  async zadd(key, score, member) {
    if (isConnected && redis) {
      try {
        return await redis.zadd(key, score, member);
      } catch (e) {
        // Fallback to memory
      }
    }
    if (!memoryStore.sortedSets.has(key)) {
      memoryStore.sortedSets.set(key, []);
    }
    const arr = memoryStore.sortedSets.get(key);
    // Remove if member exists
    const idx = arr.findIndex(item => item.member === member);
    if (idx !== -1) arr.splice(idx, 1);
    arr.push({ score, member });
    arr.sort((a, b) => a.score - b.score);
    return 1;
  },

  async zremrangebyscore(key, min, max) {
    if (isConnected && redis) {
      try {
        return await redis.zremrangebyscore(key, min, max);
      } catch (e) {}
    }
    if (!memoryStore.sortedSets.has(key)) return 0;
    const arr = memoryStore.sortedSets.get(key);
    const minVal = min === '-inf' ? -Infinity : parseFloat(min);
    const maxVal = max === '+inf' ? Infinity : parseFloat(max);
    const before = arr.length;
    const filtered = arr.filter(item => item.score < minVal || item.score > maxVal);
    memoryStore.sortedSets.set(key, filtered);
    return before - filtered.length;
  },

  async zcount(key, min, max) {
    if (isConnected && redis) {
      try {
        return await redis.zcount(key, min, max);
      } catch (e) {}
    }
    if (!memoryStore.sortedSets.has(key)) return 0;
    const arr = memoryStore.sortedSets.get(key);
    const minVal = min === '-inf' ? -Infinity : parseFloat(min);
    const maxVal = max === '+inf' ? Infinity : parseFloat(max);
    return arr.filter(item => item.score >= minVal && item.score <= maxVal).length;
  },

  async zrangebyscore(key, min, max) {
    if (isConnected && redis) {
      try {
        return await redis.zrangebyscore(key, min, max);
      } catch (e) {}
    }
    if (!memoryStore.sortedSets.has(key)) return [];
    const arr = memoryStore.sortedSets.get(key);
    const minVal = min === '-inf' ? -Infinity : parseFloat(min);
    const maxVal = max === '+inf' ? Infinity : parseFloat(max);
    return arr.filter(item => item.score >= minVal && item.score <= maxVal).map(i => i.member);
  },

  async sadd(key, member) {
    if (isConnected && redis) {
      try {
        return await redis.sadd(key, member);
      } catch (e) {}
    }
    if (!memoryStore.sets.has(key)) {
      memoryStore.sets.set(key, new Set());
    }
    const set = memoryStore.sets.get(key);
    const before = set.size;
    set.add(member);
    return set.size - before;
  },

  async smembers(key) {
    if (isConnected && redis) {
      try {
        return await redis.smembers(key);
      } catch (e) {}
    }
    if (!memoryStore.sets.has(key)) return [];
    return Array.from(memoryStore.sets.get(key));
  },

  async set(key, value, exSeconds) {
    if (isConnected && redis) {
      try {
        if (exSeconds) {
          return await redis.set(key, JSON.stringify(value), 'EX', exSeconds);
        }
        return await redis.set(key, JSON.stringify(value));
      } catch (e) {}
    }
    memoryStore.strings.set(key, {
      value: JSON.stringify(value),
      expiresAt: exSeconds ? Date.now() + exSeconds * 1000 : null
    });
    return 'OK';
  },

  async get(key) {
    if (isConnected && redis) {
      try {
        const val = await redis.get(key);
        return val ? JSON.parse(val) : null;
      } catch (e) {}
    }
    const item = memoryStore.strings.get(key);
    if (!item) return null;
    if (item.expiresAt && Date.now() > item.expiresAt) {
      memoryStore.strings.delete(key);
      return null;
    }
    try {
      return JSON.parse(item.value);
    } catch {
      return item.value;
    }
  }
};

export default redisClient;
