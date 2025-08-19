export interface Catalog {
  id: number;
  name: string;
}

export interface Item {
  id: number;
  catalogId: number;
  name: string;
  description: string;
  imageUrl: string;
  filters: string[];
}

export interface Filter {
  id: number;
  category: string;
  value: string;
}

export interface ApiResponse<T> {
  data: T;
}

export type ItemPayload = {
  item: Partial<Item>;
  file?: File;
};
