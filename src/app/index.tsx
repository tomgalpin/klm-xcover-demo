import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// M0 placeholder: proves the client can reach the server-side API routes.
// Replaced by the mock KLM checkout in M3.
export default function Index() {
  const [health, setHealth] = useState<string>('checking…');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((json) => setHealth(JSON.stringify(json, null, 2)))
      .catch((err) => setHealth(`error: ${String(err)}`));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>KLM × XCover Demo</Text>
      <Text style={styles.mono}>{health}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 16 },
  mono: { fontFamily: 'monospace' },
});
