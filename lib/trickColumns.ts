// In one place, because the app and the website's server must read the same.

export const TRICK_SUMMARY =
  "id,name,category_name,title,family,example,elementary,inside,section,short,for_members" as const;

export const TRICK =
  `${TRICK_SUMMARY},typing,timed,lesson,searched,related,builds_on,drawer` as const;

export const TRICK_FAMILY =
  "name,display_name,tab,about,elementary_about" as const;
