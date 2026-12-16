(async () => {
  const lifestyles = [
    { name: "À la rue", cost: 0 },
    { name: "Pauvre", cost: 5 },
    { name: "Standard", cost: 20 },
    { name: "Confortable", cost: 40 },
    { name: "Aisée", cost: 60 },
    { name: "Luxueux", cost: 200 },
    { name: "Super luxueux", cost: 500 }
  ];

  if (canvas.tokens.controlled.length !== 1) {
    ui.notifications.warn("Sélectionnez un seul token.");
    return;
  }

  const actor = canvas.tokens.controlled[0].actor;
  const sys = actor.system;

  // Lecture de la richesse (nombre simple)
  let currentWealth = sys.details?.currency ?? 0;

  // Détection robuste du style de vie
  const additionalLifestyle = sys.additionalStats?.lifestyle?.value;
  const defaultLifestyle = additionalLifestyle ?? "Standard";
  const defaultLifestyleNormalized = defaultLifestyle.trim().toLowerCase();

  // Dialogue
  const options = lifestyles
    .map(l => `<option value="${l.name}" ${l.name.trim().toLowerCase() === defaultLifestyleNormalized ? "selected" : ""}>${l.name} (${l.cost} po)</option>`)
    .join("");

  const dialogContent = `<form><div class="form-group">
      <label for="lifestyle-choice">Niveau de vie :</label>
      <select id="lifestyle-choice">${options}</select>
    </div></form>`;

  return new Promise(resolve => {
    new Dialog({
      title: "Coût de la vie à Ferremont",
      content: dialogContent,
      buttons: {
        valider: {
          icon: "<i class='fas fa-check'></i>",
          label: "Valider",
          callback: async html => {
            const choiceName = html.find("#lifestyle-choice").val();
            let idx = lifestyles.findIndex(l => l.name.toLowerCase() === choiceName.toLowerCase());
            if (idx === -1) idx = lifestyles.findIndex(l => l.name.toLowerCase() === defaultLifestyleNormalized);
            if (idx === -1) idx = 2; // fallback Standard

            let finalIdx = idx;
            let finalChoice = lifestyles[finalIdx];
            let finalCost = finalChoice.cost;
            let remaining = currentWealth - finalCost;
            let downgraded = false;

            while (remaining < 0 && finalIdx > 0) {
              finalIdx--;
              finalChoice = lifestyles[finalIdx];
              finalCost = finalChoice.cost;
              remaining = currentWealth - finalCost;
              downgraded = true;
            }

            if (remaining < 0) {
              ui.notifications.error(`${actor.name} n’a même pas de quoi survivre à Ferremont.`);
              return resolve();
            }

            // Mise à jour de currency (nombre simple)
            const updateData = { "system.details.currency": remaining };

            // Mise à jour du style de vie si champ existant
            if (additionalLifestyle !== undefined) {
              updateData["system.additionalStats.lifestyle.value"] = finalChoice.name;
            }

            await actor.update(updateData);

            // Message chat
            let message = `<h2>Coût de la vie à Ferremont</h2>
              <p><strong>${actor.name}</strong> a vécu une semaine avec un niveau de vie <strong>${finalChoice.name}</strong>.</p>
              <p>Coût : <strong>${finalCost} po</strong></p>
              <p>Richesse avant dépense : <strong>${currentWealth} po</strong></p>
              <p>Richesse restante : <strong>${remaining} po</strong></p>`;
            if (downgraded) message += `<p style="color:orange"><em>Le niveau de vie a été réduit faute de moyens.</em></p>`;

            await ChatMessage.create({
              speaker: ChatMessage.getSpeaker({ actor }),
              content: message
            });

            resolve();
          }
        },
        annuler: {
          icon: "<i class='fas fa-times'></i>",
          label: "Annuler",
          callback: () => resolve()
        }
      },
      default: "valider"
    }).render(true);
  });
})();
