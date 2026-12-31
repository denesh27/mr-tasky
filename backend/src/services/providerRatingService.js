export const recalculateProviderStats = async (dbClient, providerProfileId) => {
  const { rows } = await dbClient.query(
    `UPDATE provider_profiles p
     SET
       avg_rating = COALESCE(
         (SELECT ROUND(AVG(r.rating)::numeric, 2) FROM reviews r WHERE r.provider_profile_id = p.profile_id),
         0.00
       ),
       review_count = (
         SELECT COUNT(*)::int FROM reviews r WHERE r.provider_profile_id = p.profile_id
       ),
       updated_at = NOW()
     WHERE p.profile_id = $1
     RETURNING profile_id, avg_rating, review_count`,
    [providerProfileId],
  );
  return rows[0] || null;
};
