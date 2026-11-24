// ===== CÓDIGO PARA MOSTRAR/OCULTAR CONTRASEÑA Y CAMBIAR FORMULARIOS =====
const container = document.querySelector(".container"),
  pwShowHide = document.querySelectorAll(".showHidePw"),
  pwFields = document.querySelectorAll(".password"),
  signUp = document.querySelector(".signup-link"),
  login = document.querySelector(".login-link");

// Código para mostrar/ocultar contraseña y cambiar icono
pwShowHide.forEach((eyeIcon) => {
  eyeIcon.addEventListener("click", () => {
    pwFields.forEach((pwField) => {
      if (pwField.type === "password") {
        pwField.type = "text";
        pwShowHide.forEach((icon) => {
          icon.classList.replace("uil-eye-slash", "uil-eye");
        });
      } else {
        pwField.type = "password";
        pwShowHide.forEach((icon) => {
          icon.classList.replace("uil-eye", "uil-eye-slash");
        });
      }
    });
  });
});

// Código para aparecer formulario de registro (signup)
signUp.addEventListener("click", (e) => {
  e.preventDefault();
  container.classList.add("active");
});

// Código para aparecer formulario de login
login.addEventListener("click", (e) => {
  e.preventDefault();
  container.classList.remove("active");
});

// ===== CÓDIGO MODIFICADO DEL BOTÓN LOGIN =====
document.getElementById('btnLogin').addEventListener('click', (e) => {
    e.preventDefault(); // Evita que recargue la página
    
    const usuario = document.getElementById('usuario').value;
    const password = document.getElementById('password').value;
    
    console.log('Intentando iniciar sesión con:', usuario);
    
    if (usuario === 'fanny' && password === '12345') {
        window.location.href = 'menu1.html';
    } else {
        alert('Usuario o contraseña incorrectos');
    }
});

// Permitir login con la tecla Enter
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('btnLogin').click();
    }
});