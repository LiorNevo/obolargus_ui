import CalendarsPage from "../CalendarsPage";
import { CalendarsPageView } from "../calendars/CalendarsPageView";

describe("CalendarsPage", () => {
  it("re-exports the calendars view as the route page", () => {
    expect(CalendarsPage).toBe(CalendarsPageView);
  });
});
