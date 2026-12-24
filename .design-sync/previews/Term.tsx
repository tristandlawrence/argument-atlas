import { Term } from "frontend";

export function Default() {
  return <Term tooltip="Supported by sources that directly substantiate the claim — research, official data, primary documents.">STRONG EVIDENCE</Term>;
}

export function PlacedAbove() {
  return (
    <Term tooltip="Shown above the trigger when there isn't room below." placement="above">
      Hover or focus me
    </Term>
  );
}
