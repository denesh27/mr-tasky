const clientsByUser = new Map();

export const registerRealtimeClient = (userId, res) => {
  const key = Number(userId);
  if (!clientsByUser.has(key)) {
    clientsByUser.set(key, new Set());
  }
  clientsByUser.get(key).add(res);
};

export const unregisterRealtimeClient = (userId, res) => {
  const key = Number(userId);
  const set = clientsByUser.get(key);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    clientsByUser.delete(key);
  }
};

export const emitToUsers = (userIds, eventName, payload) => {
  const uniqueIds = new Set(
    (Array.isArray(userIds) ? userIds : [userIds])
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0),
  );

  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;

  for (const userId of uniqueIds) {
    const clients = clientsByUser.get(userId);
    if (!clients) continue;
    for (const res of clients) {
      try {
        res.write(serialized);
        if (typeof res.flush === "function") {
          res.flush();
        }
      } catch {
        unregisterRealtimeClient(userId, res);
      }
    }
  }
};

export const getConnectedRealtimeUsersCount = () => clientsByUser.size;
