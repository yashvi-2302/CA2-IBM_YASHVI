// Set this to your EC2 endpoint once the backend is ready,
// e.g. "http://<ec2-public-ip>:3000/api/register".
// While it is empty, the form simulates a successful submission.
const API_URL = "";

const form = document.getElementById("regForm");
const submitBtn = document.getElementById("submitBtn");
const formError = document.getElementById("form-error");
const successBox = document.getElementById("success");

const fields = ["name", "email", "mobile", "course", "gender", "password", "confirm"];

// Each validator returns an error message, or "" when the value is valid.
const validators = {
  name(v) {
    v = v.trim();
    if (!v) return "Enter your full name.";
    if (v.length < 2) return "Name must be at least 2 characters.";
    if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return "Use letters, spaces, and . ' - only.";
    return "";
  },
  email(v) {
    v = v.trim();
    if (!v) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email, like name@example.com.";
    return "";
  },
  mobile(v) {
    if (!v) return "Enter your mobile number.";
    if (!/^\d+$/.test(v)) return "Use digits only.";
    if (v.length !== 10) return "Mobile number must be 10 digits.";
    if (!/^[6-9]/.test(v)) return "Mobile number must start with 6, 7, 8, or 9.";
    return "";
  },
  course(v) {
    return v ? "" : "Select your course.";
  },
  gender(v) {
    return v ? "" : "Select an option.";
  },
  password(v) {
    if (!v) return "Create a password.";
    if (!passwordRules(v).every(Boolean)) return "Password does not meet the requirements below.";
    return "";
  },
  confirm(v) {
    if (!v) return "Confirm your password.";
    if (v !== form.password.value) return "Passwords do not match.";
    return "";
  },
};

function passwordRules(v) {
  return [v.length >= 8, /[A-Za-z]/.test(v), /\d/.test(v)];
}

function getValue(name) {
  if (name === "gender") {
    const checked = form.querySelector('input[name="gender"]:checked');
    return checked ? checked.value : "";
  }
  return form.elements[name].value;
}

function getWrapper(name) {
  return name === "gender"
    ? document.getElementById("gender-field")
    : form.elements[name].closest(".field");
}

function validateField(name) {
  const message = validators[name](getValue(name));
  const wrapper = getWrapper(name);
  const errorEl = document.getElementById(name + "-error");

  errorEl.textContent = message;
  wrapper.classList.toggle("invalid", Boolean(message));

  if (name !== "gender") {
    form.elements[name].setAttribute("aria-invalid", message ? "true" : "false");
    form.elements[name].setAttribute("aria-describedby", errorEl.id);
  }
  return message === "";
}

// Check each field when the person leaves it, then re-check as they type.
const touched = new Set();
fields.forEach((name) => {
  const inputs = name === "gender" ? form.querySelectorAll('input[name="gender"]') : [form.elements[name]];
  inputs.forEach((input) => {
    input.addEventListener("blur", () => {
      touched.add(name);
      validateField(name);
    });
    input.addEventListener(name === "course" || name === "gender" ? "change" : "input", () => {
      if (touched.has(name) || name === "course" || name === "gender") {
        touched.add(name);
        validateField(name);
      }
      // Keep the confirm field in step when the password changes.
      if (name === "password" && touched.has("confirm")) validateField("confirm");
    });
  });
});

// Only allow digits in the mobile field.
form.mobile.addEventListener("input", () => {
  form.mobile.value = form.mobile.value.replace(/\D/g, "");
});

// Live password checklist.
form.password.addEventListener("input", () => {
  const results = passwordRules(form.password.value);
  document.querySelectorAll("#rules li").forEach((li, i) => {
    li.classList.toggle("met", results[i]);
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.textContent = "";

  let firstInvalid = null;
  fields.forEach((name) => {
    touched.add(name);
    if (!validateField(name) && !firstInvalid) firstInvalid = name;
  });

  if (firstInvalid) {
    const target = firstInvalid === "gender"
      ? form.querySelector('input[name="gender"]')
      : form.elements[firstInvalid];
    target.focus();
    return;
  }

  const data = {
    name: form.elements.name.value.trim(),
    email: form.email.value.trim(),
    mobile: form.mobile.value,
    course: form.course.value,
    gender: getValue("gender"),
    password: form.password.value,
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Registering...";

  try {
    await sendRegistration(data);
    showSuccess(data);
  } catch (err) {
    formError.textContent = "Registration failed. Check your connection and try again.";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Register";
  }
});

async function sendRegistration(data) {
  if (!API_URL) {
    // No backend yet: pretend the server took a moment to respond.
    return new Promise((resolve) => setTimeout(resolve, 600));
  }
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Server returned " + response.status);
  return response.json();
}

function showSuccess(data) {
  document.getElementById("successName").textContent = data.name.split(" ")[0];
  document.getElementById("sumEmail").textContent = data.email;
  document.getElementById("sumMobile").textContent = "+91 " + data.mobile;
  document.getElementById("sumCourse").textContent = data.course;
  form.hidden = true;
  successBox.hidden = false;
  successBox.querySelector("h2").setAttribute("tabindex", "-1");
  successBox.querySelector("h2").focus();
}

document.getElementById("resetBtn").addEventListener("click", () => {
  form.reset();
  touched.clear();
  fields.forEach((name) => {
    document.getElementById(name + "-error").textContent = "";
    getWrapper(name).classList.remove("invalid");
  });
  document.querySelectorAll("#rules li").forEach((li) => li.classList.remove("met"));
  successBox.hidden = true;
  form.hidden = false;
  form.elements.name.focus();
});
