// UNIMAK Integrated University Management System Prototype
document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const loginScreen = $("#loginScreen");
  const appShell = $("#appShell");
  const sidebar = $(".sidebar");
  const toast = $("#toast");

  const viewTitles = {
    dashboardView: "Dashboard",
    applicationView: "Application and Admission",
    registrationView: "Course Registration",
    feesView: "Fees and Payments",
    hostelView: "Hostel Allocation",
    examsView: "Examination Results",
    profileView: "Student Profile"
  };

  const state = {
    outstanding: Number(localStorage.getItem("unimakOutstanding") ?? 2500),
    paid: Number(localStorage.getItem("unimakPaid") ?? 6000),
    hostelAllocated: localStorage.getItem("unimakHostelAllocated") === "true"
  };

  function money(value) {
    return `SLE ${Number(value).toLocaleString("en-US")}`;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 3000);
  }

  function navigateTo(viewId) {
    $$(".view").forEach(view => view.classList.remove("active-view"));
    $$(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.view === viewId));
    const target = document.getElementById(viewId);
    if (target) {
      target.classList.add("active-view");
      $("#pageTitle").textContent = viewTitles[viewId] || "UNIMAK IUMS";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    sidebar.classList.remove("open");
  }

  $$(".nav-item").forEach(button => {
    button.addEventListener("click", () => navigateTo(button.dataset.view));
  });

  $$(".quick-nav").forEach(button => {
    button.addEventListener("click", () => navigateTo(button.dataset.target));
  });

  $("#menuButton").addEventListener("click", () => sidebar.classList.toggle("open"));

  $("#togglePassword").addEventListener("click", () => {
    const input = $("#loginPassword");
    input.type = input.type === "password" ? "text" : "password";
    $("#togglePassword").textContent = input.type === "password" ? "Show" : "Hide";
  });

  $("#loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const id = $("#loginId").value.trim();
    const password = $("#loginPassword").value;
    const role = $("#loginRole").value;

    if (!id || password !== "demo123") {
      showToast("Use the demo password: demo123");
      return;
    }

    $("#currentUserRole").textContent = role;
    loginScreen.classList.add("hidden");
    appShell.classList.remove("hidden");
    showToast(`Signed in as ${role}.`);
  });

  $("#logoutButton").addEventListener("click", () => {
    appShell.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    navigateTo("dashboardView");
    showToast("You have been logged out safely.");
  });

  $("#notificationButton").addEventListener("click", () => {
    showToast("3 notices: fee balance, hostel application and semester calendar.");
  });

  $("#refreshActivity").addEventListener("click", () => {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    $("#activityList").insertAdjacentHTML("afterbegin",
      `<li><span class="dot success-dot"></span><div><strong>Audit trail refreshed</strong><small>Latest system activities loaded</small></div><time>${time}</time></li>`
    );
    showToast("Activity list refreshed.");
  });

  $("#downloadAdmission").addEventListener("click", () => {
    const text = `UNIVERSITY OF MAKENI\n\nOFFER OF ADMISSION\n\nApplicant: Alkali Marcel\nProgramme: BSc Computer Science\nStudent ID: UNIMAK/CS/2026/0142\nAcademic Year: 2026/2027\n\nYour admission has been approved by Registry.`;
    const blob = new Blob([text], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "UNIMAK_Admission_Letter.txt";
    link.click();
    URL.revokeObjectURL(link.href);
    showToast("Admission letter downloaded.");
  });

  // Course registration
  function updateCredits() {
    const total = $$(".course-check:checked").reduce((sum, box) => sum + Number(box.dataset.credit), 0);
    $("#creditTotal").textContent = total;
    return total;
  }
  $$(".course-check").forEach(box => box.addEventListener("change", updateCredits));

  $("#submitRegistration").addEventListener("click", () => {
    const credits = updateCredits();
    if (credits < 12) {
      $("#registrationMessage").textContent = "Select at least 12 credits before submission.";
      $("#registrationMessage").className = "inline-message";
      showToast("Registration requires at least 12 credits.");
      return;
    }
    $("#registrationBadge").textContent = "Submitted";
    $("#registrationBadge").className = "badge success";
    $("#registrationMessage").textContent = `Registration submitted with ${credits} credits and routed to Academic Affairs.`;
    $("#registrationMessage").className = "inline-message success-message";
    $("#dashboardRegistrationStatus").textContent = "Submitted";
    addActivity("Course registration submitted", `${credits} credits sent to Academic Affairs`);
    showToast("Course registration submitted successfully.");
  });

  // Fees and payment
  function updateFeeUI() {
    $("#paidAmount").textContent = money(state.paid);
    $("#outstandingAmount").textContent = money(state.outstanding);
    $("#dashboardOutstanding").textContent = money(state.outstanding);
    $("#balanceHeading").textContent = state.outstanding > 0 ? `${money(state.outstanding)} outstanding` : "All fees fully paid";
    $("#paymentAmountInput").max = Math.max(state.outstanding, 1);
    $("#paymentAmountInput").value = Math.max(state.outstanding, 1);

    if (state.outstanding <= 0) {
      $("#feeStatusBadge").textContent = "Fully paid";
      $("#feeStatusBadge").className = "badge success";
      $("#financeVerification").textContent = "Fully verified";
      $("#financeVerification").className = "badge success";
      $("#outstandingNote").textContent = "No outstanding balance";
      $("#dashboardPaymentStatus").textContent = "Fully confirmed";
      $("#openPaymentModal").disabled = true;
      $("#openPaymentModal").textContent = "Payment complete";
    }
  }

  $("#openPaymentModal").addEventListener("click", () => {
    if (state.outstanding <= 0) {
      showToast("There is no outstanding balance.");
      return;
    }
    $("#paymentModal").classList.remove("hidden");
  });
  $("#closePaymentModal").addEventListener("click", () => $("#paymentModal").classList.add("hidden"));
  $("#paymentModal").addEventListener("click", (event) => {
    if (event.target.id === "paymentModal") $("#paymentModal").classList.add("hidden");
  });

  $("#paymentForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = Number($("#paymentAmountInput").value);
    if (!Number.isFinite(amount) || amount <= 0 || amount > state.outstanding) {
      showToast(`Enter an amount between SLE 1 and ${money(state.outstanding)}.`);
      return;
    }

    const now = new Date();
    const txn = `TXN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const receipt = `UMR-${now.getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const dateDisplay = now.toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });

    state.outstanding -= amount;
    state.paid += amount;
    localStorage.setItem("unimakOutstanding", state.outstanding);
    localStorage.setItem("unimakPaid", state.paid);

    $("#receiptNumber").textContent = receipt;
    $("#transactionReference").textContent = txn;
    $("#receiptAmount").textContent = money(amount);
    $("#receiptDate").textContent = dateDisplay;
    $("#receiptStatus").textContent = "Confirmed";
    $("#receiptStatus").className = "badge success";

    $("#paymentHistory").insertAdjacentHTML("afterbegin",
      `<tr><td>${now.toLocaleDateString("en-GB")}</td><td>${txn}</td><td>${$("#paymentMethod").value} payment</td><td>${money(amount)}</td><td><span class="badge success">Confirmed</span></td></tr>`
    );

    updateFeeUI();
    $("#paymentModal").classList.add("hidden");
    addActivity("Payment confirmed", `${money(amount)} matched and receipt ${receipt} generated`);
    showToast("Payment confirmed. Official receipt generated.");
    navigateTo("feesView");
  });

  $("#printReceipt").addEventListener("click", () => window.print());

  // Hostel
  $("#hostelForm").addEventListener("submit", (event) => {
    event.preventDefault();
    state.hostelAllocated = true;
    localStorage.setItem("unimakHostelAllocated", "true");
    showHostelAllocation();
    addActivity("Hostel room allocated", "Fatima Hostel, Room F-204, Bed B");
    showToast("Hostel request approved and room allocated.");
  });

  function showHostelAllocation() {
    if (!state.hostelAllocated) return;
    $("#allocationPlaceholder").classList.add("hidden");
    $("#allocationDetails").classList.remove("hidden");
    $("#allocationHeading").textContent = "Room allocation confirmed";
    $("#hostelBadge").textContent = "Allocated";
    $("#hostelBadge").className = "badge success";
    $("#dashboardHostelStatus").textContent = "Room F-204";
  }

  // Results verification
  $("#runVerification").addEventListener("click", () => {
    const button = $("#runVerification");
    button.disabled = true;
    button.textContent = "Checking records...";
    $("#resultsPanel").style.opacity = "0.45";

    window.setTimeout(() => {
      button.textContent = "Verification passed";
      $("#resultsPanel").style.opacity = "1";
      $("#resultsPanel").scrollIntoView({ behavior: "smooth", block: "start" });
      addActivity("Results verification completed", "Student ID, programme and registered courses matched");
      showToast("Verification passed. Correctly matched results displayed.");
    }, 900);
  });

  $("#printResults").addEventListener("click", () => window.print());

  // Profile
  $("#profileForm").addEventListener("submit", (event) => {
    event.preventDefault();
    addActivity("Profile updated", "Contact details saved to the Registry record");
    showToast("Profile changes saved successfully.");
  });

  function addActivity(title, detail) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    $("#activityList").insertAdjacentHTML("afterbegin",
      `<li><span class="dot success-dot"></span><div><strong>${title}</strong><small>${detail}</small></div><time>${time}</time></li>`
    );
  }

  updateFeeUI();
  showHostelAllocation();
  updateCredits();
});
