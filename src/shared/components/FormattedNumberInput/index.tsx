import { InputNumber } from "antd";
import type { InputNumberProps } from "antd";
import { formatDotNumber, parseDotNumber } from "./utils";

export type FormattedNumberInputProps = InputNumberProps<number>;

export function FormattedNumberInput({
  className = "",
  precision = 0,
  formatter,
  parser,
  ...props
}: FormattedNumberInputProps) {
  return (
    <InputNumber<number>
      {...props}
      precision={precision}
      className={`tabular-nums ${className}`.trim()}
      formatter={formatter ?? ((value) => formatDotNumber(value))}
      parser={parser ?? parseDotNumber}
    />
  );
}
