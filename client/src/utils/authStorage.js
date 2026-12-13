export function getStoredItem(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key) || null;
}

export function setStoredSession(tokenKey, userKey, token, userObj, rememberMe = true) {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);

  const storage = rememberMe ? localStorage : sessionStorage;
  if (token) storage.setItem(tokenKey, token);
  if (userObj) storage.setItem(userKey, JSON.stringify(userObj));
}

export function updateStoredUser(userKey, userObj) {
  if (localStorage.getItem(userKey) !== null) {
    localStorage.setItem(userKey, JSON.stringify(userObj));
  } else if (sessionStorage.getItem(userKey) !== null) {
    sessionStorage.setItem(userKey, JSON.stringify(userObj));
  } else {
    localStorage.setItem(userKey, JSON.stringify(userObj));
  }
}

export function clearStoredSession(tokenKey, userKey) {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);
}
