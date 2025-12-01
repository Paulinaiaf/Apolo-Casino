getMenu ('Perfil');

    function getMenu(_id){
        const elemento = document.getElementById(_id);
        console.log(elemento)
        elemento.innerHTML=`
        <nav class="navbar">
            <a class="navbar-brand" href="#home">
            <img src="logo.png" alt="Apolo Casino" width="66" height="60">
            </a>
            <ul class="nav-menu">
                <li><a href="index.html" class="nav-link">Inicio</a></li>
                <li><a href="perfil.html" class="nav-link ">Mi Perfil</a></li>
                <li><a href="transacciones.html" class="nav-link">Transacciones</a></li>
                <li><a href="mesa-ruleta.html" class="nav-link">Ruleta</a></li>
                <li><a href="#" class="nav-link" onclick="cerrarSesion()">Cerrar Sesión</a></li>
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