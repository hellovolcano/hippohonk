// Asks for confirmation, then removes a band from a festival's lineup.
// `band` is a row from GET /api/lineups/:festivalId, where `id` is the lineup
// row's id (what DELETE /api/lineups/:id expects) and `name` is the band's.
// Resolves true only if the lineup entry was actually deleted.
export async function confirmAndRemoveFromLineup(band) {
  const confirmed = window.confirm(
    `Remove "${band.name}" from this festival's lineup? The band and its ratings will be kept.`
  );
  if (!confirmed) return false;

  const res = await fetch(`/api/lineups/${band.id}`, {
    method: "DELETE",
    credentials: "include",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || "Failed to remove band from lineup");
  }

  return true;
}
