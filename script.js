"use strict";

const display = document.querySelector("#display");
const expression = document.querySelector("#expression");
const keypad = document.querySelector(".keypad");

let currentInput = "0";
let storedValue = null;
let pendingOperator = null;
let waitingForOperand = false;
let lastOperator = null;
let lastOperand = null;
let completedExpression = "";

const operatorNames = {
  "+": "+",
  "−": "−",
  "×": "×",
  "÷": "÷",
};

function render() {
  display.textContent = currentInput;
  expression.textContent =
    storedValue !== null && pendingOperator
      ? `${formatNumber(storedValue)} ${pendingOperator}`
      : completedExpression;

  keypad.querySelectorAll("[data-operator]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.operator === pendingOperator),
    );
  });
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    throw new Error("Result is not finite");
  }
  return String(Number(value.toPrecision(12)));
}

function clear() {
  currentInput = "0";
  storedValue = null;
  pendingOperator = null;
  waitingForOperand = false;
  lastOperator = null;
  lastOperand = null;
  completedExpression = "";
  render();
}

function enterDigit(digit) {
  if (currentInput === "Error" || waitingForOperand) {
    currentInput = digit;
    waitingForOperand = false;
    completedExpression = "";
  } else if (currentInput === "0") {
    currentInput = digit;
  } else if (currentInput === "-0") {
    currentInput = `-${digit}`;
  } else {
    currentInput += digit;
  }
  render();
}

function enterDecimal() {
  if (currentInput === "Error" || waitingForOperand) {
    currentInput = "0.";
    waitingForOperand = false;
    completedExpression = "";
  } else if (!currentInput.includes(".")) {
    currentInput += ".";
  }
  render();
}

function calculate(left, right, operator) {
  switch (operator) {
    case "+":
      return left + right;
    case "−":
      return left - right;
    case "×":
      return left * right;
    case "÷":
      return right === 0 ? NaN : left / right;
    default:
      return right;
  }
}

function showResult(value) {
  try {
    currentInput = formatNumber(value);
  } catch {
    currentInput = "Error";
    storedValue = null;
    pendingOperator = null;
    lastOperator = null;
    lastOperand = null;
  }
}

function chooseOperator(operator) {
  const inputValue = Number(currentInput);
  if (!Number.isFinite(inputValue)) {
    clear();
    return;
  }

  if (pendingOperator && !waitingForOperand) {
    const result = calculate(storedValue, inputValue, pendingOperator);
    showResult(result);
    if (currentInput === "Error") {
      render();
      return;
    }
    storedValue = Number(currentInput);
  } else {
    storedValue = inputValue;
  }

  pendingOperator = operatorNames[operator];
  waitingForOperand = true;
  lastOperator = null;
  lastOperand = null;
  completedExpression = "";
  render();
}

function equals() {
  if (pendingOperator && storedValue !== null) {
    const rightValue = Number(currentInput);
    const operator = pendingOperator;
    const result = calculate(storedValue, rightValue, operator);
    completedExpression = `${formatNumber(storedValue)} ${operator} ${formatNumber(rightValue)} =`;
    lastOperator = operator;
    lastOperand = rightValue;
    storedValue = null;
    pendingOperator = null;
    waitingForOperand = true;
    showResult(result);
    render();
    return;
  }

  if (lastOperator && lastOperand !== null) {
    showResult(calculate(Number(currentInput), lastOperand, lastOperator));
    waitingForOperand = true;
    render();
  }
}

function changeSign() {
  if (currentInput !== "0" && currentInput !== "Error") {
    currentInput = currentInput.startsWith("-")
      ? currentInput.slice(1)
      : `-${currentInput}`;
    completedExpression = "";
  }
  render();
}

function backspace() {
  if (waitingForOperand) return;
  if (currentInput === "Error" || currentInput.length <= 1) {
    currentInput = "0";
  } else if (currentInput.length === 2 && currentInput.startsWith("-")) {
    currentInput = "0";
  } else {
    currentInput = currentInput.slice(0, -1);
  }
  render();
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.digit !== undefined) {
    enterDigit(button.dataset.digit);
  } else if (button.dataset.operator) {
    chooseOperator(button.dataset.operator);
  } else {
    switch (button.dataset.action) {
      case "clear":
        clear();
        break;
      case "backspace":
        backspace();
        break;
      case "decimal":
        enterDecimal();
        break;
      case "sign":
        changeSign();
        break;
      case "equals":
        equals();
        break;
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (/^\d$/.test(event.key)) {
    enterDigit(event.key);
  } else if (event.key === "." || event.key === ",") {
    enterDecimal();
  } else if (["+", "-", "*", "/"].includes(event.key)) {
    const operators = { "+": "+", "-": "−", "*": "×", "/": "÷" };
    chooseOperator(operators[event.key]);
  } else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    equals();
  } else if (event.key === "Backspace") {
    backspace();
  } else if (event.key === "Escape" || event.key === "Delete") {
    clear();
  }
});

render();
