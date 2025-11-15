/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "./App";

function mockFetchResponse(data, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
  });
}

describe("Commission Calculator (React App)", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test("calculates commission using API and displays results", async () => {
    const apiResponse = {
      AvalphaTechnologiesCommissionAmount: 550.0,
      CompetitorCommissionAmount: 95.5,
      AvalphaLocalAmount: 200.0,
      AvalphaForeignAmount: 350.0,
      CompetitorLocalAmount: 20.0,
      CompetitorForeignAmount: 75.5,
    };

    global.fetch.mockImplementation(() => mockFetchResponse(apiResponse));

    render(<App />);

    fireEvent.change(screen.getByLabelText(/Local Sales Count/i), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByLabelText(/Foreign Sales Count/i), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByLabelText(/Average Sale Amount/i), {
      target: { value: "100" },
    });

    fireEvent.click(screen.getByRole("button", { name: /calculate commission/i }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    const call = global.fetch.mock.calls[0];
    expect(call[0]).toContain("/api/commission/calculate");

    const requestBody = JSON.parse(call[1].body);
    expect(requestBody.localSalesCount).toBe(10);
    expect(requestBody.foreignSalesCount).toBe(10);
    expect(requestBody.averageSaleAmount).toBe(100);

    expect(await screen.findByText("£550.00")).toBeInTheDocument();
    expect(screen.getByText("£95.50")).toBeInTheDocument();
  });

  test("shows validation error when fields are empty", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /calculate commission/i }));

    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent(/valid numeric values/i);
  });

  test("handles server error correctly", async () => {
    global.fetch.mockImplementation(() =>
      mockFetchResponse({ message: "Server error" }, false, 500)
    );

    render(<App />);

    fireEvent.change(screen.getByLabelText(/Local Sales Count/i), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/Foreign Sales Count/i), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/Average Sale Amount/i), {
      target: { value: "50" },
    });

    fireEvent.click(screen.getByRole("button", { name: /calculate commission/i }));

    const error = await screen.findByRole("alert");
    expect(error.textContent).toMatch(/Server error|500/i);
  });
});
