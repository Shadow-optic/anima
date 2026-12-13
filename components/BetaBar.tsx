/**
 * Beta bar: a slim notice at the top of every page, and the feedback form.
 *
 * The notice dates the label data and says the grades are informational, as
 * the README asks before brand grades are shown to the public. Feedback goes
 * to analytics when it is on, or to an email address when one is configured;
 * with neither, the button is hidden rather than offering a dead end.
 */

import { useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { theme } from "@/config/theme";
import { Button } from "@/components/ui";
import { analyticsEnabled, track } from "@/lib/analytics";

/** Date the real catalog's label data was read (see shared/food/real). */
export const LABEL_DATA_DATE = "Nov 24, 2026";

const FEEDBACK_EMAIL = process.env.EXPO_PUBLIC_FEEDBACK_EMAIL ?? "";
const MAX_LEN = 2000;

export function BetaBar() {
  const [open, setOpen] = useState(false);
  const canSendFeedback = analyticsEnabled || FEEDBACK_EMAIL.length > 0;

  return (
    <View style={s.bar}>
      <Text style={s.text} numberOfLines={2}>
        <Text style={s.tag}>BETA</Text>
        {"  "}Label data as of {LABEL_DATA_DATE}. Not veterinary advice.
      </Text>
      {canSendFeedback ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Send feedback" onPress={() => setOpen(true)} style={s.link}>
          <Text style={s.linkText}>Feedback</Text>
        </Pressable>
      ) : null}
      {open ? <FeedbackForm onClose={() => setOpen(false)} /> : null}
    </View>
  );
}

function FeedbackForm({ onClose }: { onClose: () => void }) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const trimmed = message.trim();

  const send = () => {
    if (!trimmed) return;
    const text = trimmed.slice(0, MAX_LEN);
    const contact = email.trim().slice(0, 200) || undefined;
    if (analyticsEnabled) {
      track("feedback_submitted", { message: text, email: contact });
      setSent(true);
      return;
    }
    const body = contact ? `${text}\n\nReply to: ${contact}` : text;
    void Linking.openURL(
      `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent("ANIMA beta feedback")}&body=${encodeURIComponent(body)}`
    );
    setSent(true);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet} accessibilityViewIsModal>
          {sent ? (
            <>
              <Text style={s.title}>Thank you</Text>
              <Text style={s.body}>Every note gets read. It shapes what gets built next.</Text>
              <Button title="Close" onPress={onClose} />
            </>
          ) : (
            <>
              <Text style={s.title}>What should we know?</Text>
              <Text style={s.body}>What confused you, what you wanted to find, or what you would change.</Text>
              <TextInput
                accessibilityLabel="Your feedback"
                style={[s.input, s.multiline]}
                value={message}
                onChangeText={(t) => setMessage(t.slice(0, MAX_LEN))}
                multiline
                placeholder="Type here"
                placeholderTextColor={theme.colors.textTertiary}
              />
              <TextInput
                accessibilityLabel="Email, optional"
                style={s.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Email if you want a reply (optional)"
                placeholderTextColor={theme.colors.textTertiary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <View style={s.row}>
                <Button title="Cancel" variant="secondary" onPress={onClose} />
                <Button title="Send" variant="accent" disabled={!trimmed} onPress={send} />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.bottomSheet,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceBorder,
  },
  text: { flex: 1, color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm, lineHeight: 16 },
  tag: { color: theme.colors.warning, fontWeight: theme.fontWeights.bold, letterSpacing: 1 },
  link: { paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.sm, minHeight: 32, justifyContent: "center" },
  linkText: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, textDecorationLine: "underline" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", padding: theme.spacing.base },
  sheet: {
    width: "100%",
    maxWidth: 440,
    gap: theme.spacing.md,
    padding: theme.spacing.xl,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.bottomSheet,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
  },
  title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: theme.fontWeights.semibold },
  body: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.base, lineHeight: 20 },
  input: {
    color: theme.colors.textPrimary,
    fontSize: theme.fontSizes.base,
    borderWidth: 1,
    borderColor: theme.colors.surfaceBorder,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
  },
  multiline: { minHeight: 120, textAlignVertical: "top" },
  row: { flexDirection: "row", justifyContent: "flex-end", gap: theme.spacing.sm },
});
