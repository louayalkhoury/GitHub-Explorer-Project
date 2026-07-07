// ===============================
// GitHub API Service (Logic)
// ===============================
class GitHubService {
  constructor() {
    this.baseUrl = 'https://api.github.com/users'
  }

  async getUser(username) {
    const res = await fetch(`${this.baseUrl}/${username}`)
    if (!res.ok) {
      throw new Error('User not found')
    }
    return res.json()
  }

  async getRepos(username) {
    const res = await fetch(
      `${this.baseUrl}/${username}/repos?per_page=100`
    )
    if (!res.ok) {
      if (res.status === 403) {
        throw new Error('Rate limit exceeded. Please try again later.')
      }
      throw new Error('Repositories not found')
    }
    const repos = await res.json()
    if (!Array.isArray(repos)) return []
    // sort by stars and return top 8
    repos.sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    return repos.slice(0, 8)
  }
}

// ===============================
// UI Class (DOM)
// ===============================
class UI {
  constructor() {
    this.avatar = document.querySelector('.profile-avatar')
    this.username = document.querySelector('.profile-username')
    this.name = document.querySelector('.profile-name')
    this.bio = document.querySelector('.profile-bio')
    this.stats = document.querySelector('.profile-stats')
    this.reposGrid = document.querySelector('.repos-grid')
    this.searchBtn = document.querySelector('.search-btn')
    this.profileCard = document.querySelector('.profile-card')
    this.errorEl = document.querySelector('.profile-error')
    this.profileEmpty = document.querySelector('.profile-empty')
  }

  setLoading(loading) {
    if (this.searchBtn) {
      this.searchBtn.disabled = loading
      this.searchBtn.textContent = loading ? 'Searching...' : 'Search'
    }
    if (this.profileCard) this.profileCard.classList.toggle('is-loading', loading)
  }

  renderUser(user) {
    this.clearError()
    if (this.profileCard) this.profileCard.classList.remove('is-empty')
    if (this.avatar) this.avatar.src = user.avatar_url
    if (this.avatar) this.avatar.alt = `Avatar of ${user.login}`
    if (this.username) this.username.textContent = user.login
    if (this.name) this.name.textContent = user.name || 'No name'
    if (this.bio) this.bio.textContent = user.bio || 'No bio available'
    if (this.stats) {
      this.stats.innerHTML = `
      <span class="stat"><strong>${user.followers}</strong> Followers</span>
      <span class="stat"><strong>${user.following}</strong> Following</span>
      <span class="stat"><strong>${user.public_repos}</strong> Repositories</span>
    `
    }
  }

  renderRepos(repos) {
    if (!this.reposGrid) return
    this.reposGrid.innerHTML = ''
    if (!repos || !repos.length) {
      this.reposGrid.innerHTML = '<p class="repos-empty">No public repositories.</p>'
      return
    }
    repos.forEach(repo => {
      const repoCard = document.createElement('article')
      repoCard.className = 'repo-card'
      repoCard.innerHTML = `
        <h4 class="repo-name">${escapeHtml(repo.name)}</h4>
        <p class="repo-desc">${escapeHtml(repo.description || 'No description')}</p>
        <div class="repo-meta">
          <span class="repo-lang">${escapeHtml(repo.language || '—')}</span>
          <span class="repo-stars">★ ${repo.stargazers_count}</span>
        </div>
      `
      this.reposGrid.appendChild(repoCard)
    })
  }

  clearError() {
    if (this.errorEl) this.errorEl.classList.remove('is-visible')
  }

  showError(message) {
    if (this.username) this.username.textContent = '—'
    if (this.name) this.name.textContent = ''
    if (this.bio) this.bio.textContent = ''
    if (this.avatar) this.avatar.src = 'https://via.placeholder.com/120?text=:('
    if (this.avatar) this.avatar.alt = 'Placeholder avatar'
    if (this.stats) this.stats.innerHTML = ''
    if (this.reposGrid) this.reposGrid.innerHTML = ''
    if (this.errorEl) {
      this.errorEl.textContent = message
      this.errorEl.classList.add('is-visible')
    } else {
      this.bio.textContent = message
    }
  }

  showEmpty() {
    if (this.profileCard) this.profileCard.classList.add('is-empty')
    if (this.profileEmpty) this.profileEmpty.style.display = 'block'
    if (this.username) this.username.textContent = ''
    if (this.name) this.name.textContent = ''
    if (this.bio) this.bio.textContent = ''
    if (this.avatar) {
      this.avatar.src = ''
      this.avatar.alt = ''
    }
    if (this.stats) this.stats.innerHTML = ''
    if (this.reposGrid) this.reposGrid.innerHTML = ''
    if (this.errorEl) this.errorEl.classList.remove('is-visible')
  }
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// ===============================
// App Controller
// ===============================
const form = document.querySelector('.search-form')
const input = document.querySelector('.search-input')
const githubService = new GitHubService()
const ui = new UI()

// initialize empty state on load
ui.showEmpty()

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const username = input ? input.value.trim() : ''
    if (!username) {
      ui.showEmpty()
      return
    }

    ui.setLoading(true)
    try {
      const [user, repos] = await Promise.all([
        githubService.getUser(username),
        githubService.getRepos(username)
      ])
      ui.renderUser(user)
      ui.renderRepos(repos)
    } catch (err) {
      ui.showError(err.message)
    } finally {
      ui.setLoading(false)
    }
  })
} else {
  console.warn('Search form not found in DOM')
}
