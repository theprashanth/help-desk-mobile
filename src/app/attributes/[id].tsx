import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Header } from '../../components/Header';
import { cachedContact, loadContact } from '../../lib/contacts';
import { customerName, fmtDate } from '../../lib/format';
import type { ContactDetail } from '../../lib/types';
import { colors } from '../../theme';
import { Card, Field } from '../../components/Card';

/** Every attribute we know about a person, and their company. */
export default function AllAttributes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<ContactDetail | undefined>(cachedContact(id));
  useEffect(() => { loadContact(id).then(setData).catch(() => {}); }, [id]);
  if (!data) return <View style={{ flex: 1 }}><Header back title="All details" /><ActivityIndicator style={{ marginTop: 30 }} /></View>;
  const c = data.customer;
  const sess = c.session || {};
  const attrs = Object.entries(c.attributes || {});
  return (
    <View style={{ flex: 1, backgroundColor: colors.screen }}>
      <Header back title={customerName(c)} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 40 }}>
        <Card title="Person">
          <Field label="Name" value={c.name} />
          <Field label="Email" value={c.email} />
          <Field label="Phone" value={c.phone} />
          <Field label="User id" value={c.externalId} copy />
          <Field label="Internal id" value={c.id} copy />
          <Field label="Tags" value={(c.tags || []).join(', ')} />
          <Field label="Blocked" value={c.blocked ? 'Yes' : 'No'} last />
        </Card>
        <Card title="Session">
          <Field label="Location" value={sess.country} />
          <Field label="Time zone" value={sess.timezone} />
          <Field label="Browser" value={sess.browser} />
          <Field label="OS" value={sess.os} />
          <Field label="Device" value={sess.device} />
          <Field label="Last page" value={sess.currentPage} />
          <Field label="Conversations" value={sess.totalConversations} />
          <Field label="First seen" value={sess.firstSeen ? fmtDate(sess.firstSeen) : undefined} />
          <Field label="Last seen" value={sess.lastSeen ? fmtDate(sess.lastSeen) : undefined} last />
        </Card>
        {attrs.length ? (
          <Card title="Custom attributes">
            {attrs.map(([k, v], i) => <Field key={k} label={k} value={v} last={i === attrs.length - 1} />)}
          </Card>
        ) : null}
        <Card title="Company">
          {data.company ? (
            <>
              <Field label="Name" value={data.company.name} />
              <Field label="Website" value={data.company.website} />
              <Field label="Plan" value={data.company.plan} />
              <Field label="Size" value={data.company.size} last />
            </>
          ) : <Field label="Company" value="None" last />}
        </Card>
        {data.pageViews.length ? (
          <Card title="Recent pages">
            {data.pageViews.slice(0, 8).map((p, i, a) => <Field key={p.url} label={fmtDate(p.at)} value={p.url} last={i === a.length - 1} />)}
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}
