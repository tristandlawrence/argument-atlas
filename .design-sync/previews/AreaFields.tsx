import { useState } from "react";
import { AreaFields } from "frontend";

const NONE = { state: "", federalElectorate: "", stateElectorate: "", council: "", remoteness: "", areaAdvantage: "" };

export function Empty() {
  const [value, setValue] = useState(NONE);
  return <AreaFields value={value} onChange={setValue} />;
}

export function Found() {
  const [value, setValue] = useState({ ...NONE, state: "NSW", federalElectorate: "Sydney", stateElectorate: "Sydney", council: "Sydney" });
  return <AreaFields value={value} onChange={setValue} />;
}
