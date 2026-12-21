import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FormattedNumberInput } from "./index";

describe("FormattedNumberInput", () => {
  it("formats initial value with dot thousand separators", () => {
    render(<FormattedNumberInput value={1000000} aria-label="Giá" />);

    expect(screen.getByRole("spinbutton", { name: "Giá" })).toHaveValue(
      "1.000.000",
    );
  });

  it("formats typed digits and emits numeric value", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <FormattedNumberInput aria-label="Giá" onChange={handleChange} />,
    );

    const input = screen.getByRole("spinbutton", { name: "Giá" });
    await user.type(input, "2500000");

    expect(input).toHaveValue("2.500.000");
    expect(handleChange).toHaveBeenLastCalledWith(2500000);
  });

  it("clears without coercing empty input to 0", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <FormattedNumberInput
        defaultValue={500000}
        aria-label="Giá"
        onChange={handleChange}
      />,
    );

    const input = screen.getByRole("spinbutton", { name: "Giá" });
    await user.clear(input);

    expect(input).toHaveValue("");
    expect(handleChange).not.toHaveBeenLastCalledWith(0);
  });
});
