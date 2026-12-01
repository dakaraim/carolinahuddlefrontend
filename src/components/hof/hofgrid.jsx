
import { useState, useEffect } from "react";
import HofCard from "./hofcard";
import PlayerModal from "./playermodal";

const API_URL = "https://carolinahuddlebackend-1.onrender.com/api/players";
const BACKEND_URL = API_URL.replace("/api/players", "");

const initialForm = {
  name: "",
  number: "",
  position: "",
  years: "",
  description: "",
  img_name: "",
};

// Get the correct image location
const getPlayerImageSrc = (imgName) => {
  if (!imgName) return "";

  // Uploaded images come from the backend
  if (imgName.startsWith("uploads/")) {
    return `${BACKEND_URL}/${imgName}`;
  }

  // Original images come from the React frontend
  return `${process.env.PUBLIC_URL}/${imgName.replace(/^\/+/, "")}`;
};

function HofGrid() {
  const [players, setPlayers] = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formData, setFormData] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);

  // Image upload state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // Get all Hall of Fame players from the server
  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Could not load Hall of Fame players.");
        }

        const data = await response.json();
        setPlayers(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPlayers();
  }, []);

  // Handle changes to form inputs
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setSuccess("");
  };

  // Handle selecting an image from the computer
  const handleImageChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));

    setFormErrors((current) => ({
      ...current,
      img_name: "",
    }));

    setError("");
    setSuccess("");
  };

  // Open the form to edit an existing player
  const handleEdit = (player) => {
    setEditingPlayer(player);

    setFormData({
      name: player.name,
      number: String(player.number),
      position: player.position,
      years: player.years,
      description: player.description,
      img_name: player.img_name,
    });

    setImageFile(null);
    setImagePreview(getPlayerImageSrc(player.img_name));

    setFormErrors({});
    setError("");
    setSuccess("");

    document.getElementById("add-player-section")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  // Delete a Hall of Fame player
  const handleDelete = async (player) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${player.name}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/${player.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete player.");
      }

      // Remove deleted player from React state
      setPlayers((current) =>
        current.filter((item) => item.id !== player.id)
      );

      // Close modal if deleted player is selected
      if (selectedPlayer?.id === player.id) {
        setSelectedPlayer(null);
      }

      // Cancel editing if deleted player is being edited
      if (editingPlayer?.id === player.id) {
        setEditingPlayer(null);
        setFormData(initialForm);
        setFormErrors({});
        setImageFile(null);
        setImagePreview("");
      }

      setSuccess(`${player.name} was successfully deleted!`);
    } catch (err) {
      setError(err.message);
    }
  };

  // Validate form information to match server-side Joi validation
  const validateForm = () => {
    const errors = {};
    const number = Number(formData.number);

    if (formData.name.trim().length < 2) {
      errors.name = "Name must contain at least 2 characters.";
    }

    if (
      formData.number.trim() === "" ||
      !Number.isInteger(number) ||
      number < 0 ||
      number > 99
    ) {
      errors.number = "Jersey number must be an integer between 0 and 99.";
    }

    if (formData.position.trim().length < 2) {
      errors.position = "Position must contain at least 2 characters.";
    }

    if (!formData.years.trim()) {
      errors.years = "Years played are required.";
    }

    if (formData.description.trim().length < 10) {
      errors.description = "Description must contain at least 10 characters.";
    }

    // New players need an uploaded image.
    // Existing players can keep their current image.
    if (!imageFile && !formData.img_name.trim()) {
      errors.img_name = "Please upload a player image.";
    }

    return errors;
  };

  // Submit new players or update existing players
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSuccess("");
    setError("");

    const errors = validateForm();

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setSubmitting(true);

    try {
      const isEditing = editingPlayer !== null;

      // FormData sends the image file and player information together
      const playerData = new FormData();

      playerData.append("name", formData.name.trim());
      playerData.append("number", Number(formData.number));
      playerData.append("position", formData.position.trim());
      playerData.append("years", formData.years.trim());
      playerData.append("description", formData.description.trim());

      if (imageFile) {
        playerData.append("image", imageFile);
      } else {
        // Keep the existing image when editing without a new upload
        playerData.append("img_name", formData.img_name.trim());
      }

      const response = await fetch(
        isEditing ? `${API_URL}/${editingPlayer.id}` : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          body: playerData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save player.");
      }

      if (isEditing) {
        setPlayers((current) =>
          current.map((player) =>
            player.id === editingPlayer.id ? data.player : player
          )
        );

        setSuccess("Player successfully updated!");
        setEditingPlayer(null);
      } else {
        setPlayers((current) => [...current, data.player]);

        setSuccess("Player successfully added to the Hall of Fame!");
      }

      // Reset the form and image upload
      setFormData(initialForm);
      setFormErrors({});
      setImageFile(null);
      setImagePreview("");

      const imageInput = document.getElementById("player-image");
      if (imageInput) {
        imageInput.value = "";
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Cancel editing and reset form
  const handleCancelEdit = () => {
    setEditingPlayer(null);
    setFormData(initialForm);
    setFormErrors({});
    setImageFile(null);
    setImagePreview("");
    setSuccess("");
    setError("");

    const imageInput = document.getElementById("player-image");
    if (imageInput) {
      imageInput.value = "";
    }
  };

  // Navigate between players in the player modal
  const changePlayer = (direction) => {
    if (!selectedPlayer || players.length === 0) return;

    const currentIndex = players.findIndex(
      (player) => player.id === selectedPlayer.id
    );

    const nextIndex =
      (currentIndex + direction + players.length) % players.length;

    setSelectedPlayer(players[nextIndex]);
  };

  if (loading) {
    return <p>Loading Hall of Fame players...</p>;
  }

  if (error && players.length === 0) {
    return <p className="error-message">{error}</p>;
  }

  return (
    <>
      {/* Hall of Fame player list - data pulled from server */}
      <div id="hof-grid">
        {players.map((player) => (
          <HofCard
            key={player.id}
            player={player}
            onClick={() => setSelectedPlayer(player)}
            onEdit={() => handleEdit(player)}
            onDelete={() => handleDelete(player)}
          />
        ))}
      </div>

      {/* Player details modal */}
      <PlayerModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        onNext={() => changePlayer(1)}
        onPrevious={() => changePlayer(-1)}
      />

      {/* Add and Edit Player Form */}
      <section id="add-player-section">
        <div className="add-player-heading">
          <h2>
            {editingPlayer ? "EDIT" : "ADD TO THE"}{" "}
            <span>HALL OF FAME</span>
          </h2>

          <p>
            {editingPlayer
              ? `Update information for ${editingPlayer.name}.`
              : "Recognize another Carolina Panthers legend."}
          </p>
        </div>

        <form id="add-player-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Player Name</label>

              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                required
              />

              {formErrors.name && (
                <p className="form-error">{formErrors.name}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="number">Jersey Number</label>

              <input
                id="number"
                name="number"
                type="number"
                min="0"
                max="99"
                step="1"
                value={formData.number}
                onChange={handleChange}
                required
              />

              {formErrors.number && (
                <p className="form-error">{formErrors.number}</p>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="position">Position</label>

              <input
                id="position"
                name="position"
                type="text"
                value={formData.position}
                onChange={handleChange}
                required
              />

              {formErrors.position && (
                <p className="form-error">{formErrors.position}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="years">Years Played</label>

              <input
                id="years"
                name="years"
                type="text"
                value={formData.years}
                onChange={handleChange}
                required
              />

              {formErrors.years && (
                <p className="form-error">{formErrors.years}</p>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Player Description</label>

            <textarea
              id="description"
              name="description"
              rows="4"
              value={formData.description}
              onChange={handleChange}
              required
            />

            {formErrors.description && (
              <p className="form-error">{formErrors.description}</p>
            )}
          </div>

          {/* IMAGE UPLOAD */}
          <div className="form-group">
            <label htmlFor="player-image">Upload Player Image</label>

            <input
              id="player-image"
              name="image"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />

            <p className="image-help">
              Select an image from your computer. Maximum size: 5 MB.
            </p>

            {imagePreview && (
              <div className="image-preview">
                <p>
                  {editingPlayer && !imageFile
                    ? "Current Player Image:"
                    : "Image Preview:"}
                </p>

                <img
                  src={imagePreview}
                  alt="Player preview"
                  style={{
                    width: "150px",
                    height: "150px",
                    objectFit: "cover",
                    borderRadius: "8px",
                  }}
                />
              </div>
            )}

            {formErrors.img_name && (
              <p className="form-error">{formErrors.img_name}</p>
            )}
          </div>

          {success && <p className="form-success">{success}</p>}

          {error && <p className="form-error">{error}</p>}

          <button
            type="submit"
            id="add-player-button"
            disabled={submitting}
          >
            {submitting
              ? "SAVING..."
              : editingPlayer
                ? "UPDATE PLAYER"
                : "ADD PLAYER"}
          </button>

          {editingPlayer && (
            <button
              type="button"
              onClick={handleCancelEdit}
            >
              CANCEL EDIT
            </button>
          )}
        </form>
      </section>
    </>
  );
}
export default HofGrid;
