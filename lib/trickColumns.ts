// What the pages read of a trick and of a drawer. In one place, because the app reads them
// (api/tricks.ts) and the website's server reads them for it (lib/site/pageData.ts).

export const TRICK_SUMMARY =
  "id,name,category_name,title,family,example,elementary,inside,section,short,for_members" as const;

export const TRICK =
  `${TRICK_SUMMARY},typing,timed,lesson,searched,related,drawer` as const;

export const TRICK_FAMILY =
  "name,display_name,tab,about,elementary_about" as const;
