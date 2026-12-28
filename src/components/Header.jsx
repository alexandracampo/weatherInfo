import '../styles/header.css';

function Header({ title2, showTitle2 = true }) {

    return (
        <header className='header-container'>
            <p className='header-text1'>WeatherInfo</p>
            {showTitle2 && <h1 className='header-text2'>{title2}</h1>}
        </header>
    );
}

export default Header;
