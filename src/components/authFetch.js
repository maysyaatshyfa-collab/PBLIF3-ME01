const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://pblif3-me01.enzonic.dev/api";
 
const fetchAsli = window.fetch.bind(window);
 
window.fetch = (url, options = {}) => {
    const token = sessionStorage.getItem("token");
 
    if (!token || !String(url).startsWith(API_URL)) {
        return fetchAsli(url, options);
    }
 
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);
 
    return fetchAsli(url, { ...options, headers });
};
 