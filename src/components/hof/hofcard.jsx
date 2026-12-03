
const BACKEND_URL = "https://carolinahuddlebackend-1.onrender.com";

function HofCard({ player, onClick, onEdit, onDelete }) {
  const imageSrc = player.img_name.startsWith("uploads/")
    ? `${BACKEND_URL}/${player.img_name}`
    : `${process.env.PUBLIC_URL}/${player.img_name.replace(/^\/+/, "")}`;

  return (
    <div className="hof-card">
      <div onClick={onClick} className="hof-card-content">
        <img
          src={imageSrc}
          alt={player.name}
          className="hof-card-image"
        />
        <h3>{player.name}</h3>
      </div>

      <div className="hof-card-actions">
        <button
          type="button"
          className="hof-edit-button"
          onClick={(event) => {
            event.stopPropagation();
            onEdit();
          }}
        >
          EDIT
        </button>

        <button
          type="button"
          className="hof-delete-button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
        >
          DELETE
        </button>
      </div>
    </div>
  );
}

export default HofCard;
