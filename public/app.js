
const API_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:3000'
  : 'https://msnrega-project.onrender.com';
let currentLanguage = 'en';
let chartInstance = null;

const translations = {
  en: {
    title: 'MGNREGA District Tracker',
    subtitle: 'Know Your Rights, Track Progress',
    selectDistrict: 'Select Your District',
    detectLocation: 'Use My Location',
    detecting: 'Finding your location...',
    households: 'Households Working',
    jobs: 'Job Cards Issued',
    spent: 'Money Spent',
    completion: 'Work Completion',
    performance: 'District Performance',
    good: 'Good Performance',
    average: 'Average Performance',
    needsAttention: 'Needs Attention'
  },
  te: {
    title: 'మనరేగా జిల్లా ట్రాకర్',
    subtitle: 'మీ హక్కులు తెలుసుకోండి, పురోగతిని చూడండి',
    selectDistrict: 'మీ జిల్లా ఎంచుకోండి',
    detectLocation: 'నా స్థానం ఉపయోగించండి',
    detecting: 'మీ స్థానం కనుగొంటోంది...',
    households: 'పనిచేస్తున్న కుటుంబాలు',
    jobs: 'జాబ్ కార్డులు జారీ',
    spent: 'ఖర్చు చేసిన డబ్బు',
    completion: 'పని పూర్తి',
    performance: 'జిల్లా పనితీరు',
    good: 'మంచి పనితీరు',
    average: 'సగటు పనితీరు',
    needsAttention: 'శ్రద్ధ అవసరం'
  }
};


async function loadDistricts() {
  try {
    const response = await fetch(`${API_URL}/api/districts`);
    const data = await response.json();
    
    const select = document.getElementById('district-select');
    select.innerHTML = '<option value="">Select Your District</option>';
    
    data.districts.forEach(district => {
      const option = document.createElement('option');
      option.value = district;
      option.textContent = district;
      select.appendChild(option);
    });


    select.addEventListener('change', (e) => {
      if (e.target.value) {
        loadDistrictData(e.target.value);
      }
    });
    
  } catch (error) {
    console.error('Error loading districts:', error);
    alert('Failed to connect to server. Make sure it is running.');
  }
}


async function detectLocation() {
  const detectText = document.getElementById('detect-text');
  const btn = document.getElementById('btn-detect');
  const originalText = detectText.textContent;
  
  btn.disabled = true;
  detectText.textContent = translations[currentLanguage].detecting;

  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        
        let detectedDistrict = 'Hyderabad';
        if (latitude >= 17.3 && latitude <= 17.5 && longitude >= 78.3 && longitude <= 78.6) {
          detectedDistrict = 'Hyderabad';
        } else if (latitude >= 17.0 && latitude <= 17.8 && longitude >= 78.0 && longitude <= 79.0) {
          detectedDistrict = 'Medchal-Malkajgiri';
        }

        document.getElementById('district-select').value = detectedDistrict;
        document.getElementById('detected-location').textContent = `📍 Detected: ${detectedDistrict}`;
        document.getElementById('detected-location').classList.remove('hidden');
        
        await loadDistrictData(detectedDistrict);
        
        btn.disabled = false;
        detectText.textContent = originalText;
      },
      (error) => {
        console.error('Location error:', error);
        alert('Could not detect location. Please select manually.');
        btn.disabled = false;
        detectText.textContent = originalText;
      }
    );
  } else {
    alert('Location not supported by your browser');
    btn.disabled = false;
    detectText.textContent = originalText;
  }
}


async function loadDistrictData(district) {
  document.getElementById('loading').classList.remove('hidden');
  document.getElementById('data-container').classList.add('hidden');

  try {
    const response = await fetch(`${API_URL}/api/district/${district}`);
    const data = await response.json();

    
    document.getElementById('metric-households').textContent = 
      `${(data.currentMonth.households / 1000).toFixed(1)}k`;
    document.getElementById('metric-jobs').textContent = 
      `${(data.currentMonth.jobCards / 1000).toFixed(1)}k`;
    document.getElementById('metric-spent').textContent = 
      `₹${data.currentMonth.expenditure}Cr`;
    document.getElementById('metric-completion').textContent = 
      `${data.currentMonth.completion}%`;

    
    updatePerformance(data.currentMonth.completion);

    
    updateChart(data.monthlyTrend);

    document.getElementById('loading').classList.add('hidden');
    document.getElementById('data-container').classList.remove('hidden');
    
  } catch (error) {
    console.error('Error loading data:', error);
    document.getElementById('loading').classList.add('hidden');
    alert('Error loading district data.');
  }
}


function updatePerformance(score) {
  const card = document.getElementById('performance-card');
  const icon = document.getElementById('performance-icon');
  const text = document.getElementById('performance-text');
  const t = translations[currentLanguage];

  if (score >= 80) {
    card.className = 'rounded-lg shadow-md p-6 mb-6 text-green-600 bg-green-50';
    icon.textContent = '✅';
    text.textContent = t.good;
  } else if (score >= 60) {
    card.className = 'rounded-lg shadow-md p-6 mb-6 text-yellow-600 bg-yellow-50';
    icon.textContent = '📊';
    text.textContent = t.average;
  } else {
    card.className = 'rounded-lg shadow-md p-6 mb-6 text-red-600 bg-red-50';
    icon.textContent = '⚠️';
    text.textContent = t.needsAttention;
  }
}


function updateChart(data) {
  const ctx = document.getElementById('trend-chart').getContext('2d');
  
  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => `Month ${d.month}`),
      datasets: [{
        label: 'Households',
        data: data.map(d => d.households),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 3,
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top'
        }
      },
      scales: {
        y: {
          beginAtZero: false
        }
      }
    }
  });
}


function setLanguage(lang) {
  currentLanguage = lang;
  const t = translations[lang];

  document.getElementById('title').textContent = t.title;
  document.getElementById('subtitle').textContent = t.subtitle;
  document.getElementById('label-select').textContent = t.selectDistrict;
  document.getElementById('detect-text').textContent = t.detectLocation;
  document.getElementById('label-households').textContent = t.households;
  document.getElementById('label-jobs').textContent = t.jobs;
  document.getElementById('label-spent').textContent = t.spent;
  document.getElementById('label-completion').textContent = t.completion;
  document.getElementById('label-performance').textContent = t.performance;

  
  document.getElementById('btn-en').className = 
    lang === 'en' ? 'px-3 py-1 rounded bg-white text-orange-600' : 'px-3 py-1 rounded bg-orange-700';
  document.getElementById('btn-te').className = 
    lang === 'te' ? 'px-3 py-1 rounded bg-white text-orange-600' : 'px-3 py-1 rounded bg-orange-700';
}


window.addEventListener('load', loadDistricts);