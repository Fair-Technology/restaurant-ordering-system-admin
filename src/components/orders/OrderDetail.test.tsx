// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ToastContext } from "../../contexts/ToastContext";
import type { IntakeOrder } from "../../services/ordersApi";
import {
  OrderDetail,
  type DetailKind,
  type UndoableAdvance,
} from "./OrderDetail";

// Resolve keys against the real bundles so the test also proves the i18n keys exist in both languages.
const bundles = {
  en: JSON.parse(
    readFileSync("public/locales/en/common.json", "utf-8"),
  ) as Record<string, unknown>,
  de: JSON.parse(
    readFileSync("public/locales/de/common.json", "utf-8"),
  ) as Record<string, unknown>,
};
let lang: "en" | "de" = "en";
const lookup = (key: string): string => {
  const value = key
    .split(".")
    .reduce<unknown>(
      (o, k) => (o as Record<string, unknown> | undefined)?.[k],
      bundles[lang],
    );
  return typeof value === "string" ? value : key;
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      lookup(key).replace(/\{\{(\w+)\}\}/g, (_m, name: string) =>
        String(vars?.[name] ?? ""),
      ),
    i18n: { language: lang },
  }),
}));
vi.mock("../../services/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/api")>()),
  useLazyGetOrderDocumentQuery: () => [vi.fn()],
}));
vi.mock("./RefundPanel", () => ({ RefundPanel: () => null }));
vi.mock("./CancelOrderPanel", () => ({
  CancelOrderPanel: () => <div data-testid="cancel-order-panel" />,
}));

afterEach(cleanup);

const baseOrder = {
  id: "o1",
  orderRef: "A1",
  state: "PLACED",
  mode: "collection",
  currency: "EUR",
  subtotalCents: 1000,
  totalCents: 1000,
  refundedCents: 0,
  refunds: [],
  items: [],
  documents: [],
  createdAt: "2026-11-28T10:00:00.000Z",
  scheduledFor: null,
} as unknown as IntakeOrder;

function setup(
  kind: DetailKind,
  order: Partial<IntakeOrder> = {},
  permissions: string[] = [],
  extra: { onAccepted?: () => void; undoableAdvance?: UndoableAdvance } = {},
) {
  const actions = {
    accept: vi.fn().mockResolvedValue(true),
    reject: vi.fn().mockResolvedValue(true),
    advance: vi.fn().mockResolvedValue(true),
    isWorking: () => false,
  };
  const o = { ...baseOrder, ...order } as IntakeOrder;
  render(
    <ToastContext.Provider value={{ success: () => {}, error: () => {} }}>
      <OrderDetail
        shopId="s1"
        order={o}
        kind={kind}
        nowMs={Date.parse("2026-11-28T10:05:00.000Z")}
        timeZone="UTC"
        defaultPrepMinutes={15}
        permissions={permissions}
        actions={actions}
        onClose={() => {}}
        {...extra}
      />
    </ToastContext.Provider>,
  );
  return { actions, order: o };
}

describe.each(["en", "de"] as const)(
  "OrderDetail decline flow (%s)",
  (language) => {
    const text = (key: string) => {
      lang = language;
      return lookup(key);
    };
    const decline = () =>
      screen.queryByRole("button", { name: text("orders.reject") });
    const why = () => screen.queryByText(text("orders.live.rejectWhy"));

    const upcoming = {
      state: "ACCEPTED",
      scheduledFor: "2026-11-29T12:00:00.000Z",
    } as Partial<IntakeOrder>;

    it("upcoming: shows Decline first, no reasons and no Accept", () => {
      lang = language;
      setup("upcoming", upcoming);
      expect(decline()).not.toBeNull();
      expect(why()).toBeNull();
      expect(
        screen.queryByRole("button", { name: /Accept|Annehmen/i }),
      ).toBeNull();
    });

    it("upcoming: Decline reveals reasons, Cancel returns and clears the reason", () => {
      lang = language;
      setup("upcoming", upcoming);
      fireEvent.click(decline()!);
      expect(why()).not.toBeNull();
      expect(decline()).toBeNull();
      const chip = screen.getByRole("button", {
        name: text("orders.rejectReason.too_busy"),
      });
      fireEvent.click(chip);
      expect(chip.getAttribute("aria-pressed")).toBe("true");
      fireEvent.click(
        screen.getByRole("button", { name: text("orders.cancel") }),
      );
      expect(why()).toBeNull();
      expect(decline()).not.toBeNull();
      fireEvent.click(decline()!);
      expect(
        screen
          .getByRole("button", { name: text("orders.rejectReason.too_busy") })
          .getAttribute("aria-pressed"),
      ).toBe("false");
    });

    it("upcoming: picking a reason and confirming calls actions.reject", () => {
      lang = language;
      const { actions, order } = setup("upcoming", upcoming);
      fireEvent.click(decline()!);
      const confirm = screen.getByRole("button", {
        name: text("orders.live.rejectOrder"),
      }) as HTMLButtonElement;
      expect(confirm.disabled).toBe(true);
      fireEvent.click(
        screen.getByRole("button", {
          name: text("orders.rejectReason.closing_soon"),
        }),
      );
      fireEvent.click(confirm);
      expect(actions.reject).toHaveBeenCalledWith(order, "closing_soon");
    });

    it("live waiting: Decline first, reasons after click, Cancel works", () => {
      lang = language;
      setup("live");
      expect(why()).toBeNull();
      fireEvent.click(decline()!);
      expect(why()).not.toBeNull();
      fireEvent.click(
        screen.getByRole("button", { name: text("orders.cancel") }),
      );
      expect(why()).toBeNull();
      expect(decline()).not.toBeNull();
    });
  },
);

describe("OrderDetail cancel-order panel gating", () => {
  const accepted = {
    state: "ACCEPTED",
    paymentStatus: "paid",
  } as Partial<IntakeOrder>;

  it("renders for an ACCEPTED paid order when the user can refund", () => {
    lang = "en";
    setup("live", accepted, ["refund_orders"]);
    expect(screen.queryByTestId("cancel-order-panel")).not.toBeNull();
  });

  it("is hidden without refund_orders or on a PLACED order", () => {
    lang = "en";
    setup("live", accepted);
    expect(screen.queryByTestId("cancel-order-panel")).toBeNull();
    cleanup();
    setup("live", { ...accepted, state: "PLACED" }, ["refund_orders"]);
    expect(screen.queryByTestId("cancel-order-panel")).toBeNull();
  });
});

describe("OrderDetail accept closes the panel", () => {
  it("calls onAccepted after a successful accept", async () => {
    lang = "en";
    const onAccepted = vi.fn();
    const { actions } = setup("live", {}, [], { onAccepted });
    fireEvent.click(screen.getByRole("button", { name: /^Accept/ }));
    await waitFor(() => expect(onAccepted).toHaveBeenCalledTimes(1));
    expect(actions.accept).toHaveBeenCalled();
  });

  it("does not call onAccepted when accept fails", async () => {
    lang = "en";
    const onAccepted = vi.fn();
    const { actions } = setup("live", {}, [], { onAccepted });
    actions.accept.mockResolvedValue(false);
    fireEvent.click(screen.getByRole("button", { name: /^Accept/ }));
    await waitFor(() => expect(actions.accept).toHaveBeenCalled());
    await Promise.resolve();
    expect(onAccepted).not.toHaveBeenCalled();
  });
});

describe("OrderDetail next step with undo", () => {
  const accepted = { state: "ACCEPTED" } as Partial<IntakeOrder>;
  const undoable = (pending: boolean) => ({
    isPending: vi.fn().mockReturnValue(pending),
    secondsLeft: vi.fn().mockReturnValue(4),
    start: vi.fn(),
    undo: vi.fn(),
  });

  it("starts the undo window instead of advancing", () => {
    lang = "en";
    const u = undoable(false);
    const { actions, order } = setup("live", accepted, [], {
      undoableAdvance: u,
    });
    fireEvent.click(screen.getByRole("button", { name: "Ready" }));
    expect(u.start).toHaveBeenCalledWith(order);
    expect(actions.advance).not.toHaveBeenCalled();
  });

  it("shows Undo while pending and undoes on click", () => {
    vi.useFakeTimers();
    lang = "en";
    const u = undoable(true);
    const { actions, order } = setup("live", accepted, [], {
      undoableAdvance: u,
    });
    expect(screen.queryByRole("button", { name: "Ready" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(u.undo).not.toHaveBeenCalled(); // double-tap guard: first 600ms are swallowed
    act(() => void vi.advanceTimersByTime(600));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(u.undo).toHaveBeenCalledWith(order.id);
    expect(u.start).not.toHaveBeenCalled();
    expect(actions.advance).not.toHaveBeenCalled();
  });

  it("advances directly without undoableAdvance", () => {
    lang = "en";
    const { actions, order } = setup("live", accepted);
    fireEvent.click(screen.getByRole("button", { name: "Ready" }));
    expect(actions.advance).toHaveBeenCalledWith(order);
  });
});

describe("OrderDetail header Accepted row", () => {
  it("is omitted for an order that was never accepted", () => {
    lang = "en";
    setup("live", {
      state: "PLACED",
      acceptedAt: null,
    } as Partial<IntakeOrder>);
    expect(screen.queryByText(lookup("orders.live.accepted"))).toBeNull();
    expect(screen.getByText(lookup("orders.live.status"))).not.toBeNull();
  });

  it("shows Automatically for an auto-accepted order", () => {
    lang = "en";
    setup("live", {
      state: "ACCEPTED",
      acceptedAt: "2026-11-29T10:00:00.000Z",
      autoAccepted: true,
    } as Partial<IntakeOrder>);
    expect(screen.getByText(lookup("orders.live.accepted"))).not.toBeNull();
    expect(
      screen.getByText(lookup("orders.live.acceptedAutomatically")),
    ).not.toBeNull();
  });
});

describe("OrderDetail refund reason", () => {
  const refund = (extra: Record<string, unknown>) => ({
    amountCents: 500,
    reason: "too_busy",
    at: "2026-11-28T10:00:00.000Z",
    lines: [],
    ...extra,
  });

  it.each([
    ["reasonCode set", { reasonCode: "too_busy" }],
    ["legacy reason code, no reasonCode", {}],
  ])("shows the translated reason (%s)", (_name, extra) => {
    lang = "en";
    setup("live", { state: "COMPLETED", refunds: [refund(extra)] } as Partial<IntakeOrder>);
    expect(screen.getByText(/Too busy/)).not.toBeNull();
    expect(screen.queryByText(/too_busy/)).toBeNull();
  });
});
