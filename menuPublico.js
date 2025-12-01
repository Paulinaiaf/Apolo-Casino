getMenu ('menuPrincipal');

    function getMenu (_id){
        const elemento = document.getElementById(_id);
        console.log(elemento)
        elemento.innerHTML = `
            <nav class="navbar">
                <a class="navbar-brand" href="#home">
                    <img src="logo.png" alt="Apolo Casino" width="66" height="60">
                </a>
                   
                <ul class="nav-menu">
                    <li><a href="index.html" class="nav-link ">Inicio</a></li>
                    <li><a href="registro.html" class="nav-link">Registro</a></li>
                    <li><a href="acceso.html" class="nav-link">Acceso</a></li>
                    <li><a href="sobre-nosotros.html" class="nav-link">Sobre Nosotros</a></li>
                    <li><a href="reglas-ruleta.html" class="nav-link">Reglas</a></li>
                </ul>
            </nav>`;
            
    }

 renderFooter('footer');

    function renderFooter(_id){
        const elemento = document.getElementById(_id);
        console.log(elemento)
        elemento.innerHTML =`
        <div class="container">
            <p>&copy; 2025 Apolo Casino Online - Proyecto Desarrollo Web y Móvil - UDP</p>
        </div>`;
    }

