import {
  fetchAssignments,
  fetchCalendarDetail,
  fetchCalendarList,
} from "../../api/calendar";
import {
  calendarAssignmentsQueryOptions,
  calendarDetailQueryOptions,
  calendarListQueryOptions,
} from "../calendarQueries";

jest.mock("../../api/calendar", () => ({
  fetchAssignments: jest.fn(),
  fetchCalendarDetail: jest.fn(),
  fetchCalendarList: jest.fn(),
}));

const list = fetchCalendarList as jest.MockedFunction<typeof fetchCalendarList>;
const detail = fetchCalendarDetail as jest.MockedFunction<
  typeof fetchCalendarDetail
>;
const assignments = fetchAssignments as jest.MockedFunction<
  typeof fetchAssignments
>;

describe("calendar query options", () => {
  it("loads the calendar list", async () => {
    list.mockResolvedValueOnce({ calendars: [] });
    const options = calendarListQueryOptions();
    expect(options.queryKey).toBeDefined();
    await (options.queryFn as unknown as () => Promise<unknown>)();
    expect(list).toHaveBeenCalledTimes(1);
  });

  it("requires a venue code for detail and forwards it", async () => {
    detail.mockResolvedValueOnce({
      calendar: {
        mic: "XNAS",
        name: "NASDAQ",
        time_zone: "America/New_York",
        coverage_from: "2020-01-01",
        coverage_to: "2026-01-01",
        weekdays: [],
        exceptions: [],
        source: "seed",
        provenance: "seed",
      },
      assigned_asset_count: 0,
      resolved_asset_count: 0,
      audit: [],
    });
    const options = calendarDetailQueryOptions("XNAS");
    expect(options.enabled).toBe(true);
    await (options.queryFn as unknown as () => Promise<unknown>)();
    expect(detail).toHaveBeenCalledWith("XNAS");

    const missing = calendarDetailQueryOptions(null);
    expect(missing.enabled).toBe(false);
    expect(() =>
      (missing.queryFn as unknown as () => Promise<unknown>)(),
    ).toThrow("A venue code is required.");
  });

  it("forwards the assignment filter", async () => {
    assignments.mockResolvedValueOnce({ assignments: [], total: 0, limit: 50, offset: 0 });
    const filter = { assetId: "asset-1", mic: "XNAS" };
    const options = calendarAssignmentsQueryOptions(filter);
    await (options.queryFn as unknown as () => Promise<unknown>)();
    expect(assignments).toHaveBeenCalledWith(filter);
  });
});
