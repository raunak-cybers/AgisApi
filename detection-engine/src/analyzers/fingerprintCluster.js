import { config } from '../config.js';

// In-memory Graph Store: Node = Fingerprint Profile, Edges = Similarity >= Threshold
const clusterGraph = {
  nodes: new Map(), // fingerprintHash -> { fingerprintHash, ip, headerSig, userAgent, headersList, lastSeen }
  edges: new Map(), // fingerprintHash -> Set of connected fingerprintHashes
  clusters: new Map() // clusterId -> Array of fingerprintHashes
};

/**
 * Calculates Jaccard Similarity between two token/header sets
 */
function computeJaccardSimilarity(setA, setB) {
  if (!setA || !setB || setA.size === 0 || setB.size === 0) return 0;
  let intersectionSize = 0;
  for (const item of setA) {
    if (setB.has(item)) intersectionSize++;
  }
  const unionSize = setA.size + setB.size - intersectionSize;
  return unionSize === 0 ? 0 : intersectionSize / unionSize;
}

/**
 * Computes vector similarity between two client fingerprint attribute profiles
 */
function computeProfileSimilarity(profileA, profileB) {
  // If exact same header signature and exact same User-Agent but different IPs
  if (profileA.headerSig && profileB.headerSig && profileA.headerSig === profileB.headerSig) {
    if (profileA.userAgent === profileB.userAgent) {
      return 0.95;
    }
    return 0.85;
  }

  const setA = new Set((profileA.headersList || []).map(h => h.toLowerCase()));
  const setB = new Set((profileB.headersList || []).map(h => h.toLowerCase()));

  const headerJaccard = computeJaccardSimilarity(setA, setB);
  const uaMatch = profileA.userAgent === profileB.userAgent ? 0.3 : 0.0;

  return Math.min(1.0, headerJaccard * 0.7 + uaMatch);
}

/**
 * Executes Connected Components on the similarity graph
 */
function rebuildConnectedComponents() {
  const visited = new Set();
  const newClusters = new Map();
  let clusterCounter = 1;

  for (const nodeId of clusterGraph.nodes.keys()) {
    if (!visited.has(nodeId)) {
      const component = [];
      const queue = [nodeId];
      visited.add(nodeId);

      while (queue.length > 0) {
        const curr = queue.shift();
        component.push(curr);

        const neighbors = clusterGraph.edges.get(curr) || new Set();
        for (const neighbor of neighbors) {
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
        }
      }

      if (component.length > 1) {
        const clusterId = `cluster_sybil_${clusterCounter++}`;
        newClusters.set(clusterId, component);
      }
    }
  }

  clusterGraph.clusters = newClusters;
}

/**
 * Fingerprint Graph Cluster Analyzer (Sybil Detection)
 */
export async function analyzeFingerprintCluster({
  fingerprintHash,
  ipAddress,
  userAgent = '',
  headerSignature = '',
  rawHeaders = []
}) {
  const now = Date.now();
  const threshold = config.thresholds.clusterSimilarityThreshold; // 0.82

  const currentProfile = {
    fingerprintHash,
    ip: ipAddress,
    userAgent,
    headerSig: headerSignature,
    headersList: Array.isArray(rawHeaders) ? rawHeaders : Object.keys(rawHeaders || {}),
    lastSeen: now
  };

  // Upsert current node
  clusterGraph.nodes.set(fingerprintHash, currentProfile);
  if (!clusterGraph.edges.has(fingerprintHash)) {
    clusterGraph.edges.set(fingerprintHash, new Set());
  }

  // Compare with other known recent nodes (limit comparison window to last 500 nodes for speed)
  const allNodes = Array.from(clusterGraph.nodes.values());
  let maxSimilarity = 0.0;
  let highestSimNode = null;

  for (const other of allNodes) {
    if (other.fingerprintHash === fingerprintHash) continue;
    // Expire stale nodes older than 1 hour
    if (now - other.lastSeen > 3600000) {
      clusterGraph.nodes.delete(other.fingerprintHash);
      clusterGraph.edges.delete(other.fingerprintHash);
      continue;
    }

    const similarity = computeProfileSimilarity(currentProfile, other);
    if (similarity > maxSimilarity) {
      maxSimilarity = similarity;
      highestSimNode = other;
    }

    if (similarity >= threshold) {
      clusterGraph.edges.get(fingerprintHash).add(other.fingerprintHash);
      if (!clusterGraph.edges.has(other.fingerprintHash)) {
        clusterGraph.edges.set(other.fingerprintHash, new Set());
      }
      clusterGraph.edges.get(other.fingerprintHash).add(fingerprintHash);
    }
  }

  // Re-cluster connected components
  rebuildConnectedComponents();

  // Find which cluster this fingerprint belongs to
  let assignedClusterId = null;
  let clusterSize = 1;
  let clusterMembers = [fingerprintHash];

  for (const [cId, members] of clusterGraph.clusters.entries()) {
    if (members.includes(fingerprintHash)) {
      assignedClusterId = cId;
      clusterSize = members.length;
      clusterMembers = members;
      break;
    }
  }

  let clusterScore = 0;
  let isSybilCluster = false;
  const reasons = [];

  if (clusterSize >= 3) {
    isSybilCluster = true;
    clusterScore = Math.min(100, Math.round((clusterSize - 2) * 20 + maxSimilarity * 35));
    reasons.push(`Sybil botnet swarm: Node matches ${clusterSize} interconnected identities in graph '${assignedClusterId}' (Similarity: ${(maxSimilarity * 100).toFixed(0)}%)`);
  } else if (clusterSize === 2) {
    clusterScore = Math.round(maxSimilarity * 50);
    reasons.push(`Correlated twin node: High similarity with node ${highestSimNode?.fingerprintHash?.substring(0, 10)}... (IP: ${highestSimNode?.ip})`);
  }

  return {
    clusterScore,
    isSybilCluster,
    clusterId: assignedClusterId,
    clusterSize,
    clusterMembers,
    similarityWithCluster: parseFloat(maxSimilarity.toFixed(2)),
    reasons
  };
}

export function getClusterGraphSummary() {
  const nodes = [];
  for (const [id, profile] of clusterGraph.nodes.entries()) {
    nodes.push({
      id,
      ip: profile.ip,
      userAgent: profile.userAgent,
      lastSeen: profile.lastSeen
    });
  }

  const links = [];
  const added = new Set();
  for (const [src, neighbors] of clusterGraph.edges.entries()) {
    for (const tgt of neighbors) {
      const key = [src, tgt].sort().join('<->');
      if (!added.has(key)) {
        added.add(key);
        links.push({ source: src, target: tgt });
      }
    }
  }

  const clusters = [];
  for (const [clusterId, members] of clusterGraph.clusters.entries()) {
    clusters.push({
      clusterId,
      size: members.length,
      members
    });
  }

  return {
    nodesCount: nodes.length,
    edgesCount: links.length,
    clustersCount: clusters.length,
    nodes,
    links,
    clusters
  };
}

export default { analyzeFingerprintCluster, getClusterGraphSummary };
