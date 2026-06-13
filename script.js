const recipes = [
  {
    id: "x-burguer",
    name: "X-Burguer",
    steps: ["bread", "lettuce", "tomato", "cheese", "cook"],
    points: 140,
  },
  {
    id: "salada",
    name: "Salada Fresh",
    steps: ["lettuce", "tomato", "bread"],
    points: 100,
  },
  {
    id: "queijo",
    name: "Torrada de Queijo",
    steps: ["bread", "cheese", "cook"],
    points: 110,
  },
  {
    id: "x-tudo",
    name: "X-Tudo",
    steps: ["bread", "lettuce", "tomato", "cheese", "bread", "cook"],
    points: 170,
  },
];

const iconMap = {
  bread: {label: "Pão", src: "assets/bread.svg"},
  lettuce: {label: "Alface", src: "assets/lettuce.svg"},
  tomato: {label: "Tomate", src: "assets/tomato.svg"},
  cheese: {label: "Queijo", src: "assets/cheese.svg"},
  cook: {label: "Cozinhar", src: "assets/cook.svg"},
};

const maxOrders = 3;
const orderDuration = 25;
const gameDuration = 60;

const ordersElement = document.getElementById("orders");
const currentRecipeElement = document.getElementById("currentRecipe");
const plateDisplay = document.getElementById("plateDisplay");
const scoreElement = document.getElementById("score");
const livesElement = document.getElementById("lives");
const timeElement = document.getElementById("time");
const btnServe = document.getElementById("btnServe");
const btnClear = document.getElementById("btnClear");
const btnUndo = document.getElementById("btnUndo");
const startButton = document.getElementById("startButton");
const overlay = document.getElementById("overlay");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");

let score = 0;
let lives = 5;
let timeLeft = gameDuration;
let orders = [];
let currentPlate = [];
let selectedOrderId = null;
let intervalId = null;
let orderTimerId = null;

const stations = Array.from(document.querySelectorAll(".station"));
stations.forEach((station) => station.addEventListener("click", () => addIngredient(station.dataset.action)));
btnServe.addEventListener("click", servePlate);
btnClear.addEventListener("click", clearPlate);
btnUndo.addEventListener("click", undoIngredient);
startButton.addEventListener("click", startGame);

function startGame() {
  score = 0;
  lives = 5;
  timeLeft = gameDuration;
  orders = [];
  currentPlate = [];
  selectedOrderId = null;
  overlay.classList.add("hidden");
  updateHud();
  spawnInitialOrders();
  selectedOrderId = orders[0]?.id || null;
  renderOrders();
  renderCurrentRecipe();
  clearInterval(intervalId);
  clearInterval(orderTimerId);
  intervalId = setInterval(gameTick, 1000);
  orderTimerId = setInterval(updateOrderTimers, 1000);
}

function gameTick() {
  timeLeft -= 1;
  updateHud();
  if (timeLeft <= 0 || lives <= 0) {
    endGame();
  }
}

function updateOrderTimers() {
  orders.forEach((order) => {
    order.time -= 1;
    if (order.time <= 0) {
      failOrder(order.id);
    }
  });
  renderOrders();
}

function spawnInitialOrders() {
  for (let i = 0; i < maxOrders; i++) {
    addOrder();
  }
}

function addOrder() {
  if (orders.length >= maxOrders) return;
  const recipe = recipes[Math.floor(Math.random() * recipes.length)];
  const order = {
    id: crypto.randomUUID(),
    recipeId: recipe.id,
    name: recipe.name,
    steps: [...recipe.steps],
    time: orderDuration,
    points: recipe.points,
  };
  orders.push(order);
  if (!selectedOrderId) selectedOrderId = order.id;
  renderOrders();
}

function renderOrders() {
  ordersElement.innerHTML = "";
  orders.forEach((order) => {
    const isSelected = order.id === selectedOrderId;
    const orderCard = document.createElement("div");
    orderCard.className = `order-card${isSelected ? " active" : ""}`;
    orderCard.innerHTML = `
      <div class="order-row">
        <img class="order-icon" src="assets/customer.svg" alt="Cliente" />
        <div>
          <h3>${order.name}</h3>
          <div class="order-meta">
            <span class="order-item">${order.points} pontos</span>
            <span class="order-item">Tempo: ${order.time}s</span>
          </div>
        </div>
      </div>
      <div class="order-items">${order.steps
        .map((step) => `<span class="order-item">${displayLabel(step)}</span>`)
        .join("")}</div>
      <div class="order-time">
        <div class="order-time-bar" style="width: ${(order.time / orderDuration) * 100}%"></div>
      </div>
    `;
    orderCard.addEventListener("click", () => selectOrder(order.id));
    ordersElement.appendChild(orderCard);
  });
}

function selectOrder(orderId) {
  selectedOrderId = orderId;
  renderOrders();
  renderCurrentRecipe();
}

function displayLabel(step) {
  return iconMap[step]?.label || step;
}

function addIngredient(action) {
  if (timeLeft <= 0 || lives <= 0) return;
  currentPlate.push(action);
  renderCurrentRecipe();
  flashStation(action);
}

function flashStation(action) {
  const station = document.querySelector(`.station[data-action="${action}"]`);
  if (!station) return;
  station.classList.add("selected");
  setTimeout(() => station.classList.remove("selected"), 170);
}

function renderCurrentRecipe() {
  currentRecipeElement.innerHTML = "";
  plateDisplay.innerHTML = "";
  const selectedOrder = orders.find((order) => order.id === selectedOrderId);

  if (!selectedOrder) {
    currentRecipeElement.innerHTML = `<p>Selecione um pedido para começar.</p>`;
    btnServe.disabled = true;
    renderPlateDisplay();
    return;
  }

  const isMatch = currentPlate.length > 0 && compareSteps(selectedOrder.steps, currentPlate);
  const isPartial = currentPlate.length > 0 && selectedOrder.steps.slice(0, currentPlate.length).every((step, index) => step === currentPlate[index]);
  const statusText = currentPlate.length === 0
    ? "Comece adicionando ingredientes ao prato."
    : isMatch
    ? "Pronto para servir!"
    : isPartial
    ? "Boa! Continue na ordem do pedido."
    : "A ordem está errada. Ajuste o prato.";

  const statusItem = document.createElement("div");
  statusItem.className = "recipe-item";
  statusItem.innerHTML = `<span>${statusText}</span>`;
  currentRecipeElement.appendChild(statusItem);

  currentPlate.forEach((step, index) => {
    const item = document.createElement("div");
    item.className = "recipe-item";
    item.innerHTML = `
      <img class="ingredient-icon" src="${iconMap[step].src}" alt="${displayLabel(step)}" />
      <span>${index + 1}. ${displayLabel(step)}</span>
    `;
    currentRecipeElement.appendChild(item);
  });

  renderPlateDisplay();
  btnServe.disabled = currentPlate.length === 0;
}

function renderPlateDisplay() {
  if (currentPlate.length === 0) {
    plateDisplay.innerHTML = `<div class="plate-slot empty">Prato vazio</div>`;
    return;
  }

  currentPlate.forEach((step) => {
    plateDisplay.innerHTML += `
      <div class="plate-slot">
        <img class="ingredient-icon" src="${iconMap[step].src}" alt="${displayLabel(step)}" />
        <span>${displayLabel(step)}</span>
      </div>
    `;
  });
}

function compareSteps(steps, plate) {
  if (!Array.isArray(steps) || !Array.isArray(plate)) return false;
  if (steps.length !== plate.length) return false;
  return steps.every((step, index) => step === plate[index]);
}

function servePlate() {
  if (currentPlate.length === 0) return;
  const selectedOrder = orders.find((order) => order.id === selectedOrderId);
  if (!selectedOrder) return;
  const correct = compareSteps(selectedOrder.steps, currentPlate);
  if (correct) {
    score += selectedOrder.points;
    orders = orders.filter((order) => order.id !== selectedOrder.id);
    addOrder();
    selectedOrderId = orders[0]?.id || null;
    clearPlate();
  } else {
    lives -= 1;
  }
  updateHud();
  renderOrders();
  renderCurrentRecipe();
}

function undoIngredient() {
  currentPlate.pop();
  renderCurrentRecipe();
}

function clearPlate() {
  currentPlate = [];
  renderCurrentRecipe();
}

function failOrder(orderId) {
  const orderWasSelected = orderId === selectedOrderId;
  orders = orders.filter((order) => order.id !== orderId);
  lives -= 1;
  addOrder();
  if (orderWasSelected) selectedOrderId = orders[0]?.id || null;
  updateHud();
  renderOrders();
  renderCurrentRecipe();
}

function updateHud() {
  scoreElement.textContent = score;
  livesElement.textContent = lives;
  timeElement.textContent = Math.max(0, timeLeft);
}

function endGame() {
  clearInterval(intervalId);
  clearInterval(orderTimerId);
  popupTitle.textContent = lives <= 0 ? "Fim de jogo" : "Tempo esgotado";
  popupMessage.textContent = `Pontuação final: ${score}. Quer jogar de novo?`;
  overlay.classList.remove("hidden");
  startButton.textContent = "Jogar novamente";
}

window.addEventListener("load", () => {
  overlay.classList.remove("hidden");
  popupTitle.textContent = "Restaurante Retro";
  popupMessage.textContent = "Prepare pratos e sirva os clientes antes do tempo acabar!";
  startButton.textContent = "Começar";
  updateHud();
  renderOrders();
  renderCurrentRecipe();
});
