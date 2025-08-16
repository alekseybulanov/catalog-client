import { defineStore } from 'pinia'
import apiClient from '@/api/axios'
import { useToast } from 'vuestic-ui'
import type { Catalog, Item, ApiResponse, ItemPayload, Filter } from '@/types'
import { debounce } from 'lodash'
// import { debounce } from '@/helpers/helpers'

interface CatalogState {
  catalogs: Catalog[]
  items: Item[]
  totalItemsCount: number
  isLoading: boolean
  currentCatalogId: number | null
  availableFilters: Filter[]
  searchQuery: string
  selectedFilters: string[]
}

const { init: showToast } = useToast()

export const useCatalogStore = defineStore('catalog', {
  state: (): CatalogState => ({
    catalogs: [],
    items: [],
    totalItemsCount: 0,
    isLoading: false,
    currentCatalogId: null,
    availableFilters: [],
    searchQuery: '',
    selectedFilters: [],
  }),

  getters: {},

  actions: {
    async fetchCatalogs() {
      this.isLoading = true
      try {
        const response = await apiClient.get<ApiResponse<Catalog[]>>('/catalogs')
        this.catalogs = response.data.data
      } catch (e) {
        showToast({ message: 'Ошибка загрузки каталогов', color: 'danger' })
      } finally {
        this.isLoading = false
      }
    },

    async fetchItems(catalogId: number) {
      this.isLoading = true
      this.currentCatalogId = catalogId
      try {
        this.searchQuery = ''
        this.selectedFilters = []
        const response = await apiClient.get<ApiResponse<Item[]>>(`/catalogs/${catalogId}/items`)
        this.items = response.data.data
      } catch (e) {
        showToast({ message: 'Ошибка загрузки элементов', color: 'danger' })
        this.items = []
      } finally {
        this.isLoading = false
      }
    },

    async fetchAvailableFilters() {
      try {
        const response = await apiClient.get<ApiResponse<Filter[]>>('/filters')
        this.availableFilters = response.data.data
      } catch (e) {
        showToast({ message: 'Ошибка загрузки фильтров', color: 'danger' })
      }
    },

    setSearchQuery(query: string) {
      this.searchQuery = query
      this.debouncedSearch()
    },

    setFilters(filters: string[]) {
      this.selectedFilters = filters
      this.debouncedSearch()
    },

    async saveItem(payload: ItemPayload) {
      const { item, file } = payload
      const isNew = !item.id
      const url = isNew ? '/items' : `/items/${item.id}`
      const method = isNew ? 'post' : 'put'

      if (isNew) {
        const isDuplicate = this.items.some(
          (existingItem) => existingItem.name.toLowerCase() === item?.name?.toLowerCase(),
        )

        if (isDuplicate) {
          showToast({
            message: 'Элемент с таким названием уже существует в этом каталоге.',
            color: 'danger',
          })
          return
        }
      }

      const formData = new FormData()
      formData.append('name', item.name || '')
      formData.append('description', item.description || '')
      if (item.filters && item.filters.length > 0) {
        formData.append('filters', JSON.stringify(item.filters))
      }
      if (!this.currentCatalogId) {
        showToast({ message: 'Каталог не выбран', color: 'danger' })
        return
      }
      formData.append('catalogId', String(this.currentCatalogId))
      if (file) {
        console.log(file)
        formData.append('imageFile', file)
        console.log('file instanceof File:', file instanceof File)
      } else if (item.imageUrl) {
        formData.append('imageUrl', item.imageUrl)
      }

      try {
        const response = await apiClient({
          method,
          url,
          data: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        })

        const savedItem = response.data.data as Item

        if (isNew) {
          this.items.push(savedItem)
        } else {
          const index = this.items.findIndex((i) => i.id === savedItem.id)
          if (index !== -1) this.items.splice(index, 1, savedItem)
        }
        showToast({ message: 'Элемент успешно сохранен!', color: 'success' })
        if (this.currentCatalogId) {
          await this.fetchItems(this.currentCatalogId)
        }
      } catch (e) {
        showToast({ message: `Ошибка при сохранении ${e}`, color: 'danger' })
      }
    },

    async deleteItem(itemId: number) {
      try {
        await apiClient.delete(`/items/${itemId}`)
        this.items = this.items.filter((i) => i.id !== itemId)
        showToast({ message: 'Элемент удален', color: 'info' })
        await this.fetchAllCatalogsAndItems()
      } catch (e) {
        showToast({ message: 'Ошибка при удалении', color: 'danger' })
      }
    },

    async fetchAllCatalogsAndItems() {
      this.isLoading = true
      try {
        const [catalogsRes, itemsRes] = await Promise.all([
          apiClient.get<ApiResponse<Catalog[]>>('/catalogs'),
          apiClient.get<ApiResponse<Item[]>>('/items/all'),
        ])
        this.catalogs = catalogsRes.data.data
        this.totalItemsCount = itemsRes.data.data.length
      } catch (e) {
        showToast({ message: 'Ошибка загрузки статистики', color: 'danger' })
      } finally {
        this.isLoading = false
      }
    },

    async addCatalog(name: string) {
      const isDuplicate = this.catalogs.some(
        (catalog) => catalog.name.toLowerCase() === name.toLowerCase(),
      )

      if (isDuplicate) {
        showToast({ message: 'Каталог с таким именем уже существует.', color: 'danger' })
        return
      }

      try {
        const response = await apiClient.post('/catalogs', { name })
        this.catalogs.push(response.data.data)
        showToast({ message: 'Каталог успешно добавлен', color: 'success' })
      } catch (e: unknown) {
        const axiosError = e as { response?: { data?: { error: string } } }
        const errorMessage = axiosError.response?.data?.error || 'Ошибка при добавлении каталога'
        showToast({ message: errorMessage, color: 'danger' })
      }
    },

    async searchItems() {
      this.isLoading = true
      try {
        const params = {
          query: this.searchQuery,
          ...(this.currentCatalogId && { catalogId: this.currentCatalogId }),
          ...(this.selectedFilters.length > 0 && { filters: this.selectedFilters.join(',') }),
        }
        const response = await apiClient.get<ApiResponse<Item[]>>('/items/search', { params })
        this.items = response.data.data
      } catch (e: unknown) {
        this.items = []
      } finally {
        this.isLoading = false
      }
    },

    debouncedSearch: debounce(async function (this: any) {
      if (!this.currentCatalogId) {
        return
      }
      if (!this.searchQuery && this.selectedFilters.length === 0) {
        await this.fetchItems(this.currentCatalogId)
      } else {
        await this.searchItems()
      }
    }, 500),

    async deleteCatalog(id: number) {
      try {
        await apiClient.delete(`/catalogs/${id}`)
        this.catalogs = this.catalogs.filter((c) => c.id !== id)
        showToast({ message: 'Каталог удалён', color: 'info' })
        await this.fetchAllCatalogsAndItems()
      } catch (e) {
        showToast({ message: 'Ошибка при удалении каталога', color: 'danger' })
      }
    },
  },
})
