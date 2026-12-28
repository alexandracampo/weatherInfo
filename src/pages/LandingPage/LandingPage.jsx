import { useEffect } from "react";
import { useWeatherData } from "../../services/useWeatherData";
import { useWeatherContext } from "../../context/WeatherContext";
import { useNavigate } from "react-router-dom";
import '../../styles/Landing.css';
import Lottie from "lottie-react";
import loadingAnimation from "../../images/Sandy-loading.json";
import { provinces } from "../../utils/provinces";

const LandingPage = () => {
    const { getDataMunicipality, getMunicipalityWeather } = useWeatherData();
    const { selectedProvince, setSelectedProvince,
        municipalities, selectedMunicip, setSelectedMunicip, isLoading, isLoadingWeather, setIsLoadingWeather,
        municipalityError } = useWeatherContext();
    const navigate = useNavigate();

    useEffect(() => {
        //Limpiamos datos para nuevas búsquedas
        setSelectedProvince('')
        setSelectedMunicip({})
    }, []);

    const handleSelectProvince = (e) => {
        setSelectedProvince('')
        setSelectedMunicip({})

        const selectedValue = e.target.value;
        setSelectedProvince(selectedValue);   //almacenar el numero de provincia seleccionada
        getDataMunicipality(selectedValue);  //Llamada a la api con ese codigo, al endpoint de municipios de esa provincia
    };

    const handleSelectMunicip = (e) => {
        const selectedId = e.target.value;
        const selectedMunicipality = municipalities?.find(
            (municip) => municip.id === selectedId
        );
        setSelectedMunicip({
            id: selectedId,
            name: selectedMunicipality ? selectedMunicipality.municipalityName : ''
        });
    };

    const handleSubmit = async () => {
        if (!selectedProvince || !selectedMunicip) {
            return;
        }
        try {
            setIsLoadingWeather(true)
            const ineCode = selectedProvince + selectedMunicip.id
            await getMunicipalityWeather(ineCode);
            navigate("/weather");
        } catch (error) {
            console.error("Error en la consulta del clima:", error);
        } finally {
            setIsLoadingWeather(false)
        }
    };

    const renderMunicipalityOptions = () => {
        if (isLoading) {
            return <option value="" disabled>Cargando datos...</option>;
        }

        if (municipalityError) {
            return <option value="" disabled>Municipios no disponibles</option>;
        }

        if (!municipalities?.length) {
            return <option value="" disabled>Selecciona un municipio</option>;
        }

        return (
            <>
                <option value="" disabled>Selecciona un municipio</option>
                {municipalities.map((municip, key) => (
                    <option key={key} value={municip.id}>
                        {municip.municipalityName}
                    </option>
                ))}
            </>
        );
    };

    return (
        <>
            <main className="container">
                <section className="landing-panel" aria-labelledby="app-title">
                    <p className="eyebrow">PRONÓSTICO LOCAL · ESPAÑA</p>
                    <h1 className="app-title" id="app-title">WeatherInfo</h1>
                    <p className="landing-description">Tu tiempo, claro y al momento.</p>

                    {isLoadingWeather ? (
                        <div className="loading-state" role="status" aria-label="Consultando el tiempo">
                            <Lottie
                                animationData={loadingAnimation}
                                loop={true}
                                style={{ width: 150, height: 150 }}
                            />
                        </div>
                    ) : (
                        <div className="weather-search">
                            <h2 className="search-heading">Busca una localidad</h2>
                            <label className="form-label" htmlFor="province">Provincia</label>
                            <select
                                id="province"
                                className="select form-item"
                                value={selectedProvince}
                                aria-label="Selecciona una provincia"
                                onChange={handleSelectProvince}
                            >
                                <option value="" disabled>Selecciona una provincia</option>
                                {provinces?.map((province) => (
                                    <option key={province?.code} value={province?.code}>
                                        {province.name}
                                    </option>
                                ))}
                            </select>

                            <label className="form-label" htmlFor="municipality">Municipio</label>
                            <select
                                id="municipality"
                                className="select form-item"
                                aria-label="Selecciona un municipio"
                                value={selectedMunicip?.id || ''}
                                onChange={handleSelectMunicip}
                                disabled={!selectedProvince}
                            >
                                {renderMunicipalityOptions()}
                            </select>
                            {municipalityError && <p className="form-error" role="alert">{municipalityError}</p>}

                            <button
                                className="button form-item"
                                disabled={!selectedProvince || !selectedMunicip?.id}
                                aria-disabled={!selectedProvince || !selectedMunicip?.id}
                                onClick={handleSubmit}
                            >
                                Consultar el tiempo
                                <span aria-hidden="true"> →</span>
                            </button>
                        </div>
                    )}
                </section>
            </main>
        </>
    );
};

export default LandingPage;

