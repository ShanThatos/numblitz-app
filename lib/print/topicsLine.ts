/** Such as "Squares", or "Squares, FOIL and 2 more". */
export const topicsLine = (titles: string[], most = 3) => {
  const shown = titles.length > most ? titles.slice(0, most - 1) : titles;
  const rest = titles.length - shown.length;
  const parts = rest ? [...shown, `${rest.toString()} more`] : shown;
  return parts.length > 1
    ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`
    : (parts[0] ?? "");
};
