import "./view-switch.css";
export function ViewSwitch({ journey = false }: { journey?: boolean }) {
  return (
    <div className="view-switch" role="group" aria-label="Portfolio view">
      {journey ? (
        <a href="/?view=compact">Compact</a>
      ) : (
        <span aria-current="page">Compact</span>
      )}
      {journey ? (
        <span aria-current="page">Journey</span>
      ) : (
        <a href="/climb/">Journey</a>
      )}
    </div>
  );
}
