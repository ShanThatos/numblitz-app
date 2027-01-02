/* eslint-disable @typescript-eslint/unbound-method -- they are called with a date below */
/** Until `jest.restoreAllMocks()`, dates are those of a device in this time zone. */
export const inTimeZone = (zone: string) => {
  const { toLocaleString, toLocaleDateString } = Date.prototype;
  const part = (date: Date, options: Intl.DateTimeFormatOptions) =>
    parseInt(
      toLocaleString.call(date, "en-US", {
        timeZone: zone,
        hourCycle: "h23",
        ...options,
      }),
    );
  const mock = (
    name: keyof Date,
    read: (this: Date, ...args: never[]) => unknown,
  ) => {
    jest.spyOn(Date.prototype, name as never).mockImplementation(read as never);
  };
  mock("getHours", function () {
    return part(this, { hour: "numeric" });
  });
  mock("getMinutes", function () {
    return part(this, { minute: "numeric" });
  });
  mock("getDate", function () {
    return part(this, { day: "numeric" });
  });
  mock("getMonth", function () {
    return part(this, { month: "numeric" }) - 1;
  });
  mock("toDateString", function () {
    return toLocaleDateString.call(this, "en-US", { timeZone: zone });
  });
  const withZone = (read: typeof toLocaleString) =>
    function (this: Date, locale: string, options: object) {
      return read.call(this, locale, { timeZone: zone, ...options });
    };
  mock("toLocaleString", withZone(toLocaleString));
  mock("toLocaleDateString", withZone(toLocaleDateString));
};
