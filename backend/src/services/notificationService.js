export const createNotification = async (
  dbClient,
  { userId, type, title, body, linkUrl = null },
) => {
  await dbClient.query(
    `INSERT INTO notifications (user_id, type, title, body, link_url)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, type, title, body, linkUrl],
  );
};
