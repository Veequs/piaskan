document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('waterMeterForm');
    const saveButton = document.getElementById('saveProtocol');
    const loadButton = document.getElementById('loadProtocol');
    const generatePDFButton = document.getElementById('generatePDF');
    const captureButtons = document.querySelectorAll('.capture-btn');

    // Camera Modal Elements
    const cameraModal = document.getElementById('cameraModal');
    const closeButton = document.querySelector('.close-button');
    const video = document.getElementById('video');
    const snapButton = document.getElementById('snap');
    const canvas = document.getElementById('canvas');
    const capturedPhotoPreview = document.getElementById('capturedPhotoPreview');
    const savePhotoButton = document.getElementById('savePhoto');
    let currentPhotoTargetId = ''; // To know which input field to update

    let stream; // To hold the camera stream

    // --- Funkcje do obsługi aparatu ---
    async function startCamera() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
            video.srcObject = stream;
            video.play();
            cameraModal.style.display = 'block';
            video.style.display = 'block';
            snapButton.style.display = 'inline-block';
            canvas.style.display = 'none';
            capturedPhotoPreview.style.display = 'none';
            savePhotoButton.style.display = 'none';
        } catch (err) {
            console.error("Błąd dostępu do kamery: ", err);
            alert("Nie można uzyskać dostępu do kamery. Upewnij się, że masz podłączoną kamerę i zezwoliłeś na dostęp.");
            cameraModal.style.display = 'none';
        }
    }

    function stopCamera() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            video.srcObject = null;
        }
    }

    snapButton.addEventListener('click', () => {
        const context = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataURL = canvas.toDataURL('image/png');
        capturedPhotoPreview.src = dataURL;

        video.style.display = 'none';
        snapButton.style.display = 'none';
        canvas.style.display = 'none'; // Możesz pokazać canvas zamiast img, jeśli wolisz
        capturedPhotoPreview.style.display = 'block';
        savePhotoButton.style.display = 'inline-block';
    });

    savePhotoButton.addEventListener('click', () => {
        const dataURL = capturedPhotoPreview.src;
        if (currentPhotoTargetId) {
            const photoInput = document.getElementById(`${currentPhotoTargetId}_photo_data`);
            const photoPreview = document.getElementById(`${currentPhotoTargetId}_photo`);
            photoInput.value = dataURL;
            photoPreview.src = dataURL;
            photoPreview.style.display = 'block';
        }
        cameraModal.style.display = 'none';
        stopCamera();
    });

    closeButton.addEventListener('click', () => {
        cameraModal.style.display = 'none';
        stopCamera();
    });

    window.addEventListener('click', (event) => {
        if (event.target === cameraModal) {
            cameraModal.style.display = 'none';
            stopCamera();
        }
    });

    captureButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            currentPhotoTargetId = event.target.dataset.target;
            startCamera();
        });
    });

    // --- Funkcje do zapisywania/wczytywania danych (localStorage) ---
    function saveFormData() {
        const formData = {};
        const inputs = form.querySelectorAll('input');
        inputs.forEach(input => {
            formData[input.id] = input.value;
        });
        localStorage.setItem('waterMeterProtocolData', JSON.stringify(formData));
        alert('Protokół został zapisany lokalnie!');
    }

    function loadFormData() {
        const savedData = localStorage.getItem('waterMeterProtocolData');
        if (savedData) {
            const formData = JSON.parse(savedData);
            for (const id in formData) {
                const input = document.getElementById(id);
                if (input) {
                    input.value = formData[id];
                    if (id.endsWith('_photo_data') && formData[id]) {
                        const photoPreviewId = id.replace('_photo_data', '_photo');
                        const photoPreview = document.getElementById(photoPreviewId);
                        if (photoPreview) {
                            photoPreview.src = formData[id];
                            photoPreview.style.display = 'block';
                        }
                    }
                }
            }
            alert('Wczytano ostatni zapisany protokół!');
        } else {
            alert('Brak zapisanego protokołu.');
        }
    }

    saveButton.addEventListener('click', (e) => {
        e.preventDefault(); // Zapobiega domyślnej wysyłce formularza
        saveFormData();
    });

    loadButton.addEventListener('click', loadFormData);

    // --- Funkcja do generowania PDF (wymaga biblioteki jsPDF) ---
    // Aby to działało, musisz dodać do swojego index.html w sekcji <head>
    // <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
    // <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
    // (Pamiętaj, aby te skrypty były ZAŁADOWANE PRZED Twoim script.js)

    generatePDFButton.addEventListener('click', async () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Możesz tutaj ręcznie pobierać dane i układać je w PDF
        // LUB, co jest łatwiejsze, użyć html2canvas do "przechwycenia" widoku formularza
        // i dodania go jako obraz do PDF.

        alert("Generowanie PDF... To może chwilę potrwać.");

        const content = document.querySelector('.container'); // Obszar, który chcesz wydrukować

        // Użycie html2canvas do renderowania HTML do obrazu
        html2canvas(content, { scale: 2 }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const imgWidth = 210; // A4 width in mm
            const pageHeight = 297; // A4 height in mm
            const imgHeight = canvas.height * imgWidth / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;

            doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                doc.addPage();
                doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            doc.save('protokol_wymiany_wodomierzy.pdf');
            alert('PDF został wygenerowany!');
        }).catch(error => {
            console.error("Błąd podczas generowania PDF:", error);
            alert("Wystąpił błąd podczas generowania PDF.");
        });
    });
});