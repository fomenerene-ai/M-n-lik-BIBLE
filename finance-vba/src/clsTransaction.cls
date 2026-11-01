VERSION 1.0 CLASS
BEGIN
  MultiUse = -1  'True
END
Attribute VB_Name = "clsTransaction"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = False
Attribute VB_Exposed = False
Option Explicit

' Une opération saisie par l'utilisateur, avant écriture dans tblTransactions.
' Montant toujours positif : le signe dépend du type (dépense négative).

Public DateOperation As Date
Public Libelle As String
Public Montant As Double
Public TypeOperation As String
Public Categorie As String
Public SousCategorie As String
Public Compte As String
Public CompteDestination As String
Public Paiement As String
Public Note As String

' Retourne la liste des erreurs, ou une chaîne vide si tout est correct.
Public Function Valider() As String
    Dim e As String

    If DateOperation < DateSerial(1990, 1, 1) Or DateOperation > DateAdd("yyyy", 5, Date) Then
        e = e & "• Date absente ou hors limites." & vbCrLf
    End If

    Select Case TypeOperation
        Case TYPE_DEPENSE, TYPE_REVENU, TYPE_VIREMENT
        Case Else
            e = e & "• Type d'opération inconnu." & vbCrLf
    End Select

    If Len(Trim$(Libelle)) = 0 And TypeOperation <> TYPE_VIREMENT Then
        e = e & "• Libellé obligatoire." & vbCrLf
    End If
    If Len(Libelle) > 255 Then e = e & "• Libellé trop long (255 caractères max)." & vbCrLf

    If Montant <= 0 Then
        e = e & "• Montant obligatoire et positif." & vbCrLf
    ElseIf Montant >= 1000000000# Then
        e = e & "• Montant trop élevé." & vbCrLf
    End If

    If Len(Trim$(Categorie)) = 0 Then e = e & "• Catégorie obligatoire." & vbCrLf
    If Len(Trim$(Compte)) = 0 Then e = e & "• Compte obligatoire." & vbCrLf

    If TypeOperation = TYPE_VIREMENT Then
        If Len(Trim$(CompteDestination)) = 0 Then
            e = e & "• Compte de destination obligatoire pour un virement." & vbCrLf
        ElseIf StrComp(CompteDestination, Compte, vbTextCompare) = 0 Then
            e = e & "• Comptes source et destination identiques." & vbCrLf
        End If
    End If

    Valider = e
End Function
