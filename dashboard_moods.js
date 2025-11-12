// ==== PHILAKOU MOOD DISPLAY LOGIC START ====
function sanitizeOutput(text) {
    if (text === null || typeof text === 'undefined') {
        return '';
    }
    const temp = document.createElement('div');
    temp.textContent = text;
    return temp.innerHTML;
}

const initialMoodLimit = 3;
let currentMoodLimit = initialMoodLimit; // This might be managed differently if "View All" fetches all at once
let allMoodsLoaded = false;

async function loadMoodEntries(limit) {
  const moodActivitiesContainer = document.getElementById('mood-activities');
  const viewAllButton = document.getElementById('viewAllMoodsBtn');
  const noEntriesMessage = document.querySelector('#mood-activities-section .no-entries');

  if (!moodActivitiesContainer) {
    console.error("Mood activities container (#mood-activities) not found.");
    if (viewAllButton) viewAllButton.style.display = 'none';
    return;
  }

  const userEmail = localStorage.getItem('userEmail');
  if (!userEmail) {
    console.warn("User email not found. Cannot load mood entries.");
    if (noEntriesMessage) {
        noEntriesMessage.textContent = 'Please log in to see your mood entries.';
        noEntriesMessage.style.display = 'block';
    }
    moodActivitiesContainer.innerHTML = '';
    if (viewAllButton) viewAllButton.style.display = 'none';
    return;
  }

  if (limit === initialMoodLimit) {
      moodActivitiesContainer.innerHTML = '<p class="loading-moods" style="text-align:center; padding:20px; color:white;">Fetching your latest moods...</p>';
      if(noEntriesMessage) noEntriesMessage.style.display = 'none';
  }

  try {
    const response = await fetch(`get_mood_entries.php?email=${encodeURIComponent(userEmail)}&limit=${limit}&page=1`);
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
    }
    const result = await response.json();

    const loadingMessageElement = moodActivitiesContainer.querySelector('p.loading-moods');
    if(loadingMessageElement) loadingMessageElement.remove();

    if (result.success) {
      const data = result.data;

      if (limit === initialMoodLimit || !moodActivitiesContainer.querySelector('.mood-card')) {
        moodActivitiesContainer.innerHTML = ''; 
      }
      
      if (data.length === 0 && moodActivitiesContainer.children.length === 0) {
        if (noEntriesMessage) {
            noEntriesMessage.textContent = 'No mood entries yet. Go to the Mood page to add one!';
            noEntriesMessage.style.display = 'block';
        }
        if (viewAllButton) viewAllButton.style.display = 'none';
        allMoodsLoaded = true;
        return;
      } else {
        if (noEntriesMessage) noEntriesMessage.style.display = 'none';
      }
      
      const fragment = document.createDocumentFragment();
      let newMoodsAdded = 0;

      data.forEach(entry => {
        // Basic de-duplication: check if an entry with this ID is already displayed
        if (entry.id && moodActivitiesContainer.querySelector(`.mood-card[data-entry-id='${entry.id}']`)) {
            return; 
        }
        newMoodsAdded++;
        const moodCard = document.createElement('div');
        moodCard.classList.add('mood-card');
        if(entry.id) moodCard.dataset.entryId = entry.id;

        let moodIconClass = 'fa-regular fa-face-smile';
        if (entry.mood) {
            const moodLower = entry.mood.toLowerCase();
            if (moodLower.includes('happy') || moodLower.includes('joyful') || moodLower.includes('excited')) moodIconClass = 'fa-regular fa-face-laugh-beam';
            else if (moodLower.includes('sad') || moodLower.includes('gloomy') || moodLower.includes('down')) moodIconClass = 'fa-regular fa-face-sad-tear';
            else if (moodLower.includes('angry') || moodLower.includes('frustrated') || moodLower.includes('irritated')) moodIconClass = 'fa-regular fa-face-angry';
            else if (moodLower.includes('calm') || moodLower.includes('peaceful') || moodLower.includes('relaxed')) moodIconClass = 'fa-regular fa-face-meh-blank';
            else if (moodLower.includes('energetic') || moodLower.includes('motivated')) moodIconClass = 'fa-solid fa-bolt';
            else if (moodLower.includes('anxious') || moodLower.includes('worried') || moodLower.includes('stressed')) moodIconClass = 'fa-regular fa-face-flushed';
            else if (moodLower.includes('tired') || moodLower.includes('exhausted')) moodIconClass = 'fa-regular fa-face-tired';
        }

        moodCard.innerHTML = `
          <div class="mood-card-header">
            <i class="mood-card-icon ${moodIconClass}"></i>
            <span class="mood-card-title">${sanitizeOutput(entry.mood)}</span>
          </div>
          <div class="mood-card-body">
            ${entry.note && entry.note.trim() !== '' ? `
              <div class="mood-card-note-section">
                <i class="mood-card-note-icon fas fa-feather-alt"></i>
                <p class="mood-card-note">${sanitizeOutput(entry.note)}</p>
              </div>
            ` : `
              <div class="mood-card-note-section">
                <p class="mood-card-note-placeholder"><i class="fas fa-minus-circle"></i> No insight recorded.</p>
              </div>
            `}
          </div>
          <div class="mood-card-footer">
            ${new Date(entry.formatted_date || entry.created_at).toLocaleString()}
          </div>
        `;
        fragment.appendChild(moodCard);
      });
      moodActivitiesContainer.appendChild(fragment);
      
      const totalCurrentlyDisplayed = moodActivitiesContainer.querySelectorAll('.mood-card').length;

      if (viewAllButton) {
        if (result.pagination && result.pagination.total !== undefined) {
            if (totalCurrentlyDisplayed >= result.pagination.total) {
                viewAllButton.style.display = 'none';
                allMoodsLoaded = true;
            } else {
                viewAllButton.style.display = 'block';
                allMoodsLoaded = false;
            }
        } else { 
            if (newMoodsAdded < limit && limit > initialMoodLimit ) { // Heuristic: if less than requested were added (and it wasn't initial load)
                viewAllButton.style.display = 'none';
                allMoodsLoaded = true;
            } else if (data.length === 0 && totalCurrentlyDisplayed >0){ // No new data, but some already there
                 viewAllButton.style.display = 'none';
                 allMoodsLoaded = true;
            }
            else {
                viewAllButton.style.display = 'block';
                allMoodsLoaded = false;
            }
        }
        if (totalCurrentlyDisplayed === 0) viewAllButton.style.display = 'none';
      }

    } else {
      console.error("API indicated failure loading mood entries:", result.message);
      if (moodActivitiesContainer.children.length === 0 || moodActivitiesContainer.innerHTML.includes('loading-moods')) {
        moodActivitiesContainer.innerHTML = '';
        if (noEntriesMessage) {
            noEntriesMessage.textContent = result.message || 'Could not load mood entries.';
            noEntriesMessage.style.display = 'block';
        }
      }
      if (viewAllButton) viewAllButton.style.display = 'none';
    }
  } catch (error) {
    console.error('Client-side error in loadMoodEntries:', error);
    const loadingMessageElement = moodActivitiesContainer.querySelector('p.loading-moods');
    if(loadingMessageElement) loadingMessageElement.remove();
    
    if (!moodActivitiesContainer.querySelector('.mood-card')) { // Only show error if no cards are present
        if (noEntriesMessage) {
            noEntriesMessage.textContent = 'An error occurred while fetching your mood entries.';
            noEntriesMessage.style.display = 'block';
        }
    }
    if (viewAllButton) viewAllButton.style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', function() {
    loadMoodEntries(initialMoodLimit);

    const viewAllMoodsButton = document.getElementById('viewAllMoodsBtn');
    if (viewAllMoodsButton) {
        viewAllMoodsButton.addEventListener('click', function() {
            if (!allMoodsLoaded) {
                // Fetch all. Assumes get_mood_entries.php returns all if limit is, e.g., 0 or very high.
                // Using a large number. The backend should cap this.
                currentMoodLimit = 1000; // Update currentMoodLimit to a "fetch all" value
                loadMoodEntries(currentMoodLimit); 
            }
        });
    }
    
    // Check login status and update UI accordingly.
    if (!localStorage.getItem('userEmail')) {
        const moodContainer = document.getElementById('mood-activities');
        const noEntriesMsg = document.querySelector('#mood-activities-section .no-entries');
        const viewAllBtn = document.getElementById('viewAllMoodsBtn');

        if (moodContainer) moodContainer.innerHTML = '';
        if (noEntriesMsg) {
            noEntriesMsg.textContent = 'Please log in to view your mood entries.';
            noEntriesMsg.style.display = 'block';
        }
        if(viewAllBtn) viewAllBtn.style.display = 'none';
    }
});
// ==== PHILAKOU MOOD DISPLAY LOGIC END ==== 