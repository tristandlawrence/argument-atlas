import { useState } from "react";
import { PostcodeElectorateField } from "frontend";

export function Empty() {
  const [value, setValue] = useState({ postcode: "", state: "", federalElectorate: "" });
  return <PostcodeElectorateField {...value} onChange={setValue} />;
}

export function Resolved() {
  const [value, setValue] = useState({ postcode: "2000", state: "NSW", federalElectorate: "Sydney" });
  return <PostcodeElectorateField {...value} onChange={setValue} />;
}
