export function requestedPage(params: URLSearchParams) {
  const value = params.get("pagina") ?? "";
  return /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export function pageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function newsListUrl(page = 1) {
  return page > 1 ? "/noticias/?pagina=" + page : "/noticias/";
}
