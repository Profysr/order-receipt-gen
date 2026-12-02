import "./MoreDetails.css";

function Detail({ label, value }) {
  return (
    <div className="a-column a-span4">
      <div className="a-row">
        <span className="a-color-tertiary">
          <span>{label}</span>:
        </span>
        <span>&nbsp;</span>
        <span>&nbsp;</span>
        <span>{value}</span>
      </div>
    </div>
  );
}

export default function MoreDetails() {
  return (
    <div className="a-row a-spacing-medium more-details">
      <div className="a-box">
        <div className="a-box-inner">
          <span className="a-size-medium a-text-bold">
            <span>More details</span>
          </span>
          <br />
          <br />

          <div className="a-row">
            <Detail
              label="Tax Collection Model"
              value="MarketplaceFacilitator"
            />
            <Detail
              label="Tax Collection Responsible Party"
              value="Amazon Services LLC"
            />
            <div className="a-column a-span4 a-span-last" />
          </div>
        </div>
      </div>
    </div>
  );
}
